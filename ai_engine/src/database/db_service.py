"""AyuTrack / AIIA CTMS - Database Connection & Migration Service.

Provides dual-engine database connectivity:
1. Production/Development MySQL (via SQLAlchemy and PyMySQL)
2. Standalone SQLite Local Fallback (ensuring 100% offline demonstration readiness)

Preserves primary keys, foreign keys, and indexes by avoiding `if_exists="replace"`.
"""

import os
from pathlib import Path
import sqlite3
from typing import Dict, Any, Optional
import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine

from ai_engine.config.settings import (
    DATA_DIR,
    SYNTHETIC_DATA_DIR,
    SYNTHETIC_V3_DATA_DIR,
    get_database_url,
    DB_HOST,
    DB_NAME,
    DB_USER,
)


CONFIG_DIR = Path(__file__).resolve().parents[2] / "config"
SCHEMA_SQL_PATH = CONFIG_DIR / "schema.sql"
SCHEMA_V3_SQL_PATH = CONFIG_DIR / "schema_v3_clinical.sql"
SEED_SQL_PATH = CONFIG_DIR / "seed_data.sql"
SQLITE_DB_PATH = DATA_DIR / "ayutrack_local.db"


class DatabaseService:
    """Manages database connection, table initialization, and constraint-safe CSV importing."""

    def __init__(self, force_sqlite: bool = False):
        self.force_sqlite = force_sqlite
        self.engine: Optional[Engine] = None
        self.is_sqlite = False
        self._initialize_engine()

    def _initialize_engine(self):
        """Try MySQL first unless force_sqlite is set; fallback seamlessly to SQLite."""
        if not self.force_sqlite:
            try:
                mysql_url = get_database_url()
                test_engine = create_engine(mysql_url, connect_args={"connect_timeout": 3})
                with test_engine.connect() as conn:
                    conn.execute(text("SELECT 1"))
                self.engine = test_engine
                self.is_sqlite = False
                print(f"[DB] Connected to MySQL database '{DB_NAME}' at {DB_HOST}.")
                return
            except Exception as e:
                print(f"[DB] MySQL unavailable ({e}). Falling back to local SQLite database.")

        sqlite_url = f"sqlite:///{SQLITE_DB_PATH}"
        self.engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        self.is_sqlite = True
        print(f"[DB] Using local SQLite database at: {SQLITE_DB_PATH}")

    def run_migrations(self):
        """Execute DDL schema, v3 clinical extension, and seed queries."""
        if not SCHEMA_SQL_PATH.exists():
            raise FileNotFoundError(f"Schema file not found at {SCHEMA_SQL_PATH}")

        schema_sql = SCHEMA_SQL_PATH.read_text(encoding="utf-8")
        v3_sql = SCHEMA_V3_SQL_PATH.read_text(encoding="utf-8") if SCHEMA_V3_SQL_PATH.exists() else ""
        seed_sql = SEED_SQL_PATH.read_text(encoding="utf-8") if SEED_SQL_PATH.exists() else ""

        if self.is_sqlite:
            conn = sqlite3.connect(SQLITE_DB_PATH)
            cursor = conn.cursor()
            cursor.executescript(schema_sql)
            if v3_sql:
                cursor.executescript(v3_sql)
            if seed_sql:
                cursor.executescript(seed_sql)
            conn.commit()
            conn.close()
            print("[DB] SQLite schema, v3 clinical extension, and seed migration executed successfully.")
        else:
            with self.engine.connect() as conn:
                for sql_block in [schema_sql, v3_sql, seed_sql]:
                    for statement in sql_block.split(";"):
                        stmt = statement.strip()
                        if stmt:
                            conn.execute(text(stmt))
                conn.commit()
            print("[DB] MySQL schema, v3 clinical extension, and seed migration executed successfully.")

    def _align_df_to_table_columns(self, df: pd.DataFrame, table_name: str, conn=None) -> pd.DataFrame:
        """Align CSV columns cleanly with SQL table definitions."""
        df = df.copy()
        if table_name == "research_sites" and "quality" in df.columns:
            df = df.rename(columns={"quality": "quality_score"})
        if table_name == "adverse_events":
            if "adverse_event_id" in df.columns and "event_id" not in df.columns:
                df["event_id"] = df["adverse_event_id"]
            if "event_term" in df.columns and "event_type" not in df.columns:
                df["event_type"] = df["event_term"]
            if "onset_date" in df.columns and "event_date" not in df.columns:
                df["event_date"] = df["onset_date"]
            if "SAE_indicator" in df.columns and "is_serious" not in df.columns:
                df["is_serious"] = df["SAE_indicator"]

        if conn is not None:
            if self.is_sqlite:
                cols = [r[1] for r in conn.execute(text(f"PRAGMA table_info({table_name})")).fetchall()]
            else:
                cols = [r[0] for r in conn.execute(text(f"SHOW COLUMNS FROM {table_name}")).fetchall()]
        else:
            with self.engine.connect() as local_conn:
                if self.is_sqlite:
                    cols = [r[1] for r in local_conn.execute(text(f"PRAGMA table_info({table_name})")).fetchall()]
                else:
                    cols = [r[0] for r in local_conn.execute(text(f"SHOW COLUMNS FROM {table_name}")).fetchall()]

        if cols:
            keep_cols = [c for c in cols if c in df.columns]
            df = df[keep_cols]
        return df

    def import_csv_to_database(self, data_dir: Path = SYNTHETIC_DATA_DIR, limit_rows: Optional[int] = None) -> Dict[str, int]:
        """Import core synthetic CSV files into constraint-enforced database tables."""
        table_file_map = [
            ("research_sites", "research_sites.csv", None),
            ("clinical_trials", "trials.csv", None),
            ("trial_sites", "trial_sites.csv", None),
            ("participants", "participants.csv", limit_rows),
            ("visits", "visits.csv", limit_rows),
            ("adverse_events", "safety_events.csv", limit_rows),
        ]
        return self._safe_replace_rows(table_file_map, data_dir)

    def import_v3_clinical_tables(
        self,
        data_dir: Path = SYNTHETIC_V3_DATA_DIR,
        limit_rows: Optional[int] = 5000
    ) -> Dict[str, int]:
        """Import v3 medicine, exposure, conmed, AE, and causality tables into SQL tables."""
        v3_mappings = [
            ("research_sites", "research_sites.csv", None),
            ("clinical_trials", "trials.csv", None),
            ("trial_sites", "trial_sites.csv", None),
            ("investigational_products", "investigational_products.csv", None),
            ("formulation_ingredients", "formulation_ingredients.csv", None),
            ("treatment_arms", "treatment_arms.csv", None),
            ("participants", "participants.csv", limit_rows),
            ("patient_treatment_exposure", "patient_treatment_exposure.csv", limit_rows),
            ("concomitant_medications", "concomitant_medications.csv", limit_rows),
            ("adverse_events", "adverse_events_v3.csv", limit_rows),
            ("adverse_event_causality_assessments", "causality_assessments.csv", limit_rows),
        ]
        # Note: if limit_rows is applied to participants, ensure child tables only keep rows whose participant_id was imported
        imported_pids = None
        counts: Dict[str, int] = {}

        with self.engine.begin() as conn:
            for table_name, _, _ in reversed(v3_mappings):
                conn.execute(text(f"DELETE FROM {table_name}"))

            for table_name, filename, row_cap in v3_mappings:
                fpath = data_dir / filename
                if not fpath.exists():
                    continue
                if table_name in ["patient_treatment_exposure", "concomitant_medications", "adverse_events"] and imported_pids is not None:
                    df = pd.read_csv(fpath, low_memory=False)
                    df = df[df["participant_id"].isin(imported_pids)]
                    if row_cap:
                        df = df.head(row_cap)
                elif table_name == "adverse_event_causality_assessments" and "adverse_events" in counts:
                    ae_ids = set(pd.read_sql(text("SELECT event_id FROM adverse_events"), conn)["event_id"])
                    df = pd.read_csv(fpath, low_memory=False)
                    df = df[df["adverse_event_id"].isin(ae_ids)]
                else:
                    df = pd.read_csv(fpath, nrows=row_cap, low_memory=False)

                if table_name == "participants":
                    imported_pids = set(df["participant_id"])

                df = self._align_df_to_table_columns(df, table_name, conn=conn)
                if table_name == "clinical_trials":
                    for col in ["trial_delay", "recruitment_shortfall"]:
                        if col in df.columns:
                            df[col] = df[col].astype(int)

                df.to_sql(
                    name=table_name,
                    con=conn,
                    if_exists="append",
                    index=False,
                    chunksize=500,
                )
                counts[table_name] = len(df)
                print(f"[DB V3 IMPORT] Table '{table_name}': {len(df):,} records imported.")
        return counts

    def _safe_replace_rows(self, table_file_map, data_dir: Path) -> Dict[str, int]:
        """Clear and insert rows without dropping table DDL/constraints."""
        imported_counts: Dict[str, int] = {}
        with self.engine.begin() as conn:
            for table_name, _, _ in reversed(table_file_map):
                conn.execute(text(f"DELETE FROM {table_name}"))
            for table_name, filename, row_cap in table_file_map:
                file_path = data_dir / filename
                if not file_path.exists():
                    continue
                df = pd.read_csv(file_path, nrows=row_cap, low_memory=False)
                df = self._align_df_to_table_columns(df, table_name, conn=conn)
                if table_name == "clinical_trials":
                    for col in ["trial_delay", "recruitment_shortfall"]:
                        if col in df.columns:
                            df[col] = df[col].astype(int)
                df.to_sql(name=table_name, con=conn, if_exists="append", index=False, chunksize=500)
                imported_counts[table_name] = len(df)
                print(f"[DB IMPORT] Table '{table_name}': {len(df):,} records imported.")
        return imported_counts


def get_db_service(force_sqlite: bool = False) -> DatabaseService:
    """Factory function for DatabaseService singleton."""
    return DatabaseService(force_sqlite=force_sqlite)


if __name__ == "__main__":
    db = get_db_service(force_sqlite=True)
    db.run_migrations()
    db.import_v3_clinical_tables(limit_rows=2000)
