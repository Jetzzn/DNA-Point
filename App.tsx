
import React from 'react';
import { HashRouter } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppRouter from './AppRouter';

const App: React.FC = () => {
  return (
    <HashRouter>
      <AuthProvider>
        <div className="max-w-md mx-auto min-h-screen bg-white shadow-lg">
          <AppRouter />
        </div>
      </AuthProvider>
    </HashRouter>
  );
};

export default App;
