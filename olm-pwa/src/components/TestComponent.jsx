import React from 'react';

const TestComponent = () => {
  return (
    <div style={{ padding: '20px', background: '#0c0f14', color: 'white', minHeight: '100vh' }}>
      <h1>Enhanced Dashboard Test</h1>
      <p>If you can see this, the enhanced dashboard is working!</p>
      <div style={{ 
        background: 'linear-gradient(135deg, #10b981, #8b5cf6)', 
        padding: '20px', 
        borderRadius: '10px',
        marginTop: '20px'
      }}>
        <h2>Modern Gradient Card</h2>
        <p>This shows the new design system is active.</p>
      </div>
    </div>
  );
};

export default TestComponent;