import { useState } from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { Dashboard } from '@/components/Dashboard';

const Index = () => {
  const [showDashboard, setShowDashboard] = useState(false);

  return (
    <div className="min-h-screen gradient-hero">
      <Header />
      
      {showDashboard ? (
        <Dashboard />
      ) : (
        <HeroSection onGetStarted={() => setShowDashboard(true)} />
      )}
    </div>
  );
};

export default Index;
