import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import PricingCard from '@/components/PricingCard';
import CheckoutModal from '@/components/CheckoutModal';
import SuccessModal from '@/components/SuccessModal';
import { Car, LogOut, User, Loader2 } from 'lucide-react';

// API'den gelen ham veri tipi
interface ApiPackage {
  id: string;
  code: string;
  name: string;
  unlimitedFlag: boolean;
  initialMinutes: number;
  price: number;
}

// UI'da kullanılan paket tipi
interface Package {
  id: string;
  title: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  icon: 'clock' | 'calendar' | 'infinity';
  popular?: boolean;
}

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [apiPackages, setApiPackages] = useState<Package[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [purchasedPlate, setPurchasedPlate] = useState('');

  // API'den paketleri çekme
  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const response = await fetch('/api/catalog/packages');
        if (!response.ok) throw new Error('Network response was not ok');
        const data: ApiPackage[] = await response.json();

        // API verisini UI formatına dönüştürme
        const formattedPackages: Package[] = data.map((pkg) => {
          let icon: 'clock' | 'calendar' | 'infinity' = 'clock';
          let period = 'day';
          let description = 'Perfect for short visits';

          if (pkg.unlimitedFlag) {
            icon = 'infinity';
            period = 'month';
            description = 'Maximum freedom';
          } else if (pkg.initialMinutes > 500) {
            icon = 'calendar';
            period = 'week';
            description = 'Great for regular users';
          }

          return {
            id: pkg.id,
            title: pkg.name,
            price: `₺${(pkg.price / 100).toFixed(0)}`,
            period: period,
            description: description,
            features: [
              pkg.unlimitedFlag ? 'Unlimited parking hours' : `${pkg.initialMinutes / 60} hours of parking`,
              'Valid in all parking zones',
              'Mobile ticket included',
              'Priority support',
            ],
            icon: icon,
            popular: pkg.code.includes('WEEKLY') || pkg.code.includes('MONTHLY'),
          };
        });

        setApiPackages(formattedPackages);
      } catch (error) {
        console.error("Failed to fetch packages:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSelectPackage = (pkg: Package) => {
    setSelectedPackage(pkg);
    setIsCheckoutOpen(true);
  };

  const handlePurchaseComplete = (plateNumber: string) => {
    setPurchasedPlate(plateNumber);
    setIsCheckoutOpen(false);
    setIsSuccessOpen(true);
  };

  const handleSuccessClose = () => {
    setIsSuccessOpen(false);
    setSelectedPackage(null);
    setPurchasedPlate('');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-button">
              <Car className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold text-foreground">ParkPass</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span>{user?.username}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-12 animate-fade-up">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Choose Your Parking Package
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select the perfect parking solution for your needs. All packages include access to our smart parking network.
          </p>
        </div>

        {/* Pricing Cards or Loading State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground">Loading packages...</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {apiPackages.map((pkg, index) => (
              <PricingCard
                key={pkg.id}
                title={pkg.title}
                price={pkg.price}
                period={pkg.period}
                description={pkg.description}
                features={pkg.features}
                icon={pkg.icon}
                popular={pkg.popular}
                onSelect={() => handleSelectPackage(pkg)}
                delay={index * 100}
              />
            ))}
          </div>
        )}

        {/* Features Section - Static */}
        <div className="mt-16 text-center animate-fade-up" style={{ animationDelay: '0.3s' }}>
          <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {/* ... other features ... */}
          </div>
        </div>
      </main>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        selectedPackage={selectedPackage}
        onComplete={handlePurchaseComplete}
      />

      <SuccessModal
        isOpen={isSuccessOpen}
        onClose={handleSuccessClose}
        selectedPackage={selectedPackage}
        plateNumber={purchasedPlate}
      />
    </div>
  );
};

export default Dashboard;