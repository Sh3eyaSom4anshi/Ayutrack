"""Input Data Validation and Preprocessing for AyuTrack AI Engine.

Ensures strict feature presence, ordering, type consistency, and physical bounds
before inference without silently imputing arbitrary values on mandatory fields.
Supports both v1/v2 numeric pipelines and the v3 exposure-aware mixed pipeline.
"""

from typing import Any, Dict, List, Tuple, Union
import numpy as np
import pandas as pd

from ai_engine.config.settings import (
    FEATURE_VALIDATION_BOUNDS,
    TRIAL_DELAY_FEATURES,
    RECRUITMENT_FEATURES,
    SAFETY_SIGNAL_FEATURES,
    SAFETY_SIGNAL_V3_NUMERIC_FEATURES,
    SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES,
    SAFETY_SIGNAL_V3_FEATURES,
)


MODEL_FEATURE_REGISTRY: Dict[str, List[str]] = {
    "trial_delay": TRIAL_DELAY_FEATURES,
    "recruitment_shortfall": RECRUITMENT_FEATURES,
    "safety_signal": SAFETY_SIGNAL_FEATURES,
    "safety_signal_v3": SAFETY_SIGNAL_V3_FEATURES,
}

# Columns in v3 where missing/unknown values are permitted by design and handled by pipeline imputers
OPTIONAL_NULLABLE_FEATURES: Dict[str, set] = {
    "safety_signal_v3": {"actual_dose", "formulation_type", "administration_route", "frequency"},
}


class InputValidationError(ValueError):
    """Raised when inference input data violates validation constraints."""
    pass


def validate_and_prepare_features(
    data: Union[Dict[str, Any], List[Dict[str, Any]], pd.DataFrame],
    model_name: str,
    strict_bounds: bool = True
) -> Tuple[pd.DataFrame, List[str]]:
    """Validate incoming inference payload and return ordered DataFrame.

    Args:
        data: Single record dictionary, list of dictionaries, or pandas DataFrame.
        model_name: Target model identifier.
        strict_bounds: If True, validates numeric feature values against physical bounds.

    Returns:
        Tuple of (validated_ordered_dataframe, record_ids)

    Raises:
        InputValidationError: If required features are missing, invalid type, or out of bounds.
    """
    if model_name not in MODEL_FEATURE_REGISTRY:
        raise InputValidationError(
            f"Unknown model_name '{model_name}'. Allowed: {list(MODEL_FEATURE_REGISTRY.keys())}"
        )

    expected_features = MODEL_FEATURE_REGISTRY[model_name]
    categorical_cols = set(SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES) if model_name == "safety_signal_v3" else set()
    allowed_nullable = OPTIONAL_NULLABLE_FEATURES.get(model_name, set())

    # Normalize input to DataFrame
    if isinstance(data, dict):
        df = pd.DataFrame([data])
    elif isinstance(data, list):
        if len(data) == 0:
            raise InputValidationError("Input record list is empty.")
        df = pd.DataFrame(data)
    elif isinstance(data, pd.DataFrame):
        df = data.copy()
    else:
        raise InputValidationError(
            f"Unsupported input type '{type(data).__name__}'. Expected dict, list of dicts, or DataFrame."
        )

    # Extract or generate record IDs for tracking
    # Check participant_id before trial_id so participant-level rows are not shadowed by trial_id
    id_column_candidates = ["record_id", "participant_id", "trial_id", "id"]
    found_id_col = next((col for col in id_column_candidates if col in df.columns), None)
    if found_id_col:
        record_ids = df[found_id_col].astype(str).tolist()
    else:
        record_ids = [f"REC_{idx:04d}" for idx in range(len(df))]

    # 1. Check Missing Features
    missing_features = [feat for feat in expected_features if feat not in df.columns]
    if missing_features:
        raise InputValidationError(
            f"Missing required feature(s) for model '{model_name}': {missing_features}. "
            f"Expected full feature list: {expected_features}"
        )

    # 2. Extract and strictly order features
    ordered_df = df[expected_features].copy()

    # 3. Check for Null / NaN values on mandatory columns
    null_counts = ordered_df.isnull().sum()
    disallowed_nulls = {
        col: int(cnt) for col, cnt in null_counts.items()
        if cnt > 0 and col not in allowed_nullable
    }
    if disallowed_nulls:
        raise InputValidationError(
            f"Input contains unexpected null/NaN values for model '{model_name}': {disallowed_nulls}. "
            "Please provide valid complete observations for mandatory features."
        )

    # 4. Type Coercion (Numeric vs Categorical)
    for col in expected_features:
        if col in categorical_cols:
            ordered_df[col] = ordered_df[col].astype("object")
        else:
            try:
                ordered_df[col] = pd.to_numeric(ordered_df[col])
            except (ValueError, TypeError) as exc:
                raise InputValidationError(
                    f"Feature '{col}' contains non-numeric values: {exc}"
                )

    # 5. Check Physical / Logical Bounds on Non-Null Numeric Columns
    if strict_bounds:
        for col in expected_features:
            if col in categorical_cols:
                continue
            if col in FEATURE_VALIDATION_BOUNDS:
                min_val, max_val = FEATURE_VALIDATION_BOUNDS[col]
                non_null = ordered_df[col].dropna()
                out_of_bounds = (non_null < min_val) | (non_null > max_val)
                if out_of_bounds.any():
                    violating_vals = non_null.loc[out_of_bounds].tolist()
                    raise InputValidationError(
                        f"Feature '{col}' contains values outside valid range [{min_val}, {max_val}]: "
                        f"Violations={violating_vals[:5]}"
                    )

    return ordered_df, record_ids
