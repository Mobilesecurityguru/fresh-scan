import { useState } from 'react';
import { Header } from '@/components/Header';
import { HeroSection } from '@/components/HeroSection';
import { Dashboard } from '@/components/Dashboard';
import { FreshnessInsights } from '@/components/FreshnessInsights';
import { PartnershipSection } from '@/components/PartnershipSection';

const Index = () => {
  const [showDashboard, setShowDashboard] = useState(false);

  return (
    <div className="min-h-screen gradient-hero">
      <Header />
      
      {showDashboard ? (
        <Dashboard />
      ) : (
        <>
          <HeroSection onGetStarted={() => setShowDashboard(true)} />
          <FreshnessInsights />
          <PartnershipSection />
        </>
      )}
    </div>
  );
};

export default Index;
