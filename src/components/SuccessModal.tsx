import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Car, Calendar, Ticket } from 'lucide-react';

interface Package {
  title: string;
  price: string;
  period: string;
}

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPackage: Package | null;
  plateNumber: string;
}

const SuccessModal = ({ isOpen, onClose, selectedPackage, plateNumber }: SuccessModalProps) => {
  const [showCheck, setShowCheck] = useState(false);
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowCheck(false);
      setShowContent(false);
      
      const checkTimer = setTimeout(() => setShowCheck(true), 200);
      const contentTimer = setTimeout(() => setShowContent(true), 600);
      
      return () => {
        clearTimeout(checkTimer);
        clearTimeout(contentTimer);
      };
    }
  }, [isOpen]);

  const ticketNumber = `PKT-${Date.now().toString(36).toUpperCase()}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md text-center">
        {/* Success Animation */}
        <div className="flex justify-center mb-6">
          <div className={`w-24 h-24 rounded-full gradient-success flex items-center justify-center ${
            showCheck ? 'animate-success-check animate-pulse-glow' : 'opacity-0'
          }`}>
            <CheckCircle2 className="w-12 h-12 text-success-foreground" />
          </div>
        </div>

        <div className={`space-y-6 ${showContent ? 'animate-fade-up' : 'opacity-0'}`}>
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Purchase Successful!
            </h2>
            <p className="text-muted-foreground">
              Your parking ticket has been activated
            </p>
          </div>

          {/* Ticket Summary */}
          <div className="bg-secondary/50 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Ticket className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Ticket Number</p>
                  <p className="font-mono font-semibold text-foreground">{ticketNumber}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Car className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Plate Number</p>
                  <p className="font-mono font-semibold text-foreground">{plateNumber}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Package</p>
                  <p className="font-semibold text-foreground">{selectedPackage?.title}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Paid</span>
                <span className="text-2xl font-bold text-primary">
                  {selectedPackage?.price}
                </span>
              </div>
            </div>
          </div>

          <Button
            variant="hero"
            size="lg"
            onClick={onClose}
            className="w-full"
          >
            Back to Dashboard
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SuccessModal;
