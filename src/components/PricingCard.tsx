import { Button } from '@/components/ui/button';
import { Check, Clock, Calendar, Infinity } from 'lucide-react';

interface PricingCardProps {
  title: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  icon: 'clock' | 'calendar' | 'infinity';
  popular?: boolean;
  onSelect: () => void;
  delay?: number;
}

const iconMap = {
  clock: Clock,
  calendar: Calendar,
  infinity: Infinity,
};

const PricingCard = ({
  title,
  price,
  period,
  description,
  features,
  icon,
  popular,
  onSelect,
  delay = 0,
}: PricingCardProps) => {
  const IconComponent = iconMap[icon];

  return (
    <div
      className={`relative bg-card rounded-2xl shadow-card hover:shadow-card-hover transition-all duration-500 p-6 flex flex-col animate-fade-up ${
        popular ? 'ring-2 ring-primary scale-105 z-10' : ''
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="gradient-primary text-primary-foreground text-xs font-semibold px-4 py-1.5 rounded-full shadow-button">
            Most Popular
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          popular ? 'gradient-primary' : 'bg-primary/10'
        }`}>
          <IconComponent className={`w-6 h-6 ${popular ? 'text-primary-foreground' : 'text-primary'}`} />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold text-foreground">{price}</span>
          <span className="text-muted-foreground">/{period}</span>
        </div>
      </div>

      <ul className="space-y-3 mb-6 flex-1">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-3 text-sm text-foreground">
            <div className="w-5 h-5 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
              <Check className="w-3 h-3 text-success" />
            </div>
            {feature}
          </li>
        ))}
      </ul>

      <Button
        variant={popular ? 'card' : 'outline'}
        size="lg"
        onClick={onSelect}
        className="w-full"
      >
        Select Package
      </Button>
    </div>
  );
};

export default PricingCard;
