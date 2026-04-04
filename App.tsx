
import React from 'react';
import CherryBlossom from './components/CherryBlossom';

const App: React.FC = () => {
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      background: '#f9eef5',
      position: 'relative',
    }}>
      <CherryBlossom />

      {/* Overlay title */}
      <div style={{
        position: 'absolute',
        top: 24,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
      }}>
        <h1 style={{
          fontFamily: "'Georgia', serif",
          fontSize: 'clamp(18px, 3vw, 32px)',
          color: '#8B4A6B',
          letterSpacing: '0.18em',
          textShadow: '0 1px 8px rgba(255,200,220,0.7)',
          margin: 0,
          fontWeight: 400,
        }}>
          桜  ·  Cherry Blossom
        </h1>
        <p style={{
          fontFamily: "'Georgia', serif",
          fontSize: 'clamp(11px, 1.5vw, 15px)',
          color: '#C08090',
          letterSpacing: '0.1em',
          marginTop: 6,
          opacity: 0.8,
        }}>
          Bézier petal flow animation
        </p>
      </div>
    </div>
  );
};

export default App;
