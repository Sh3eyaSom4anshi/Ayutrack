import React from 'react';
import './Loading.css';

export default function Loading({ text = 'Loading...', fullScreen = false }) {
  return (
    <div className={`loading-box ${fullScreen ? 'fullscreen' : ''}`}>
      <span className="loading-spinner" aria-hidden="true" />
      <span className="loading-text">{text}</span>
    </div>
  );
}
