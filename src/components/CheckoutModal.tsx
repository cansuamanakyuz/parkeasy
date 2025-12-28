import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Car, CreditCard, ArrowRight, Bitcoin, ShieldCheck, Copy, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';

// DÜZELTME: Interface'e id eklendi
interface Package {
  id: string; // Backend'den gelen UUID
  title: string;
  price: string;
  period: string;
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPackage: Package | null;
  onComplete: (plateNumber: string) => void;
}

type PaymentMethod = 'credit-card' | 'crypto';

const WALLET_ADDRESS = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';

const cryptoRates: Record<string, number> = {
  USDT: 1,
  BTC: 0.000024,
  ETH: 0.00041,
};

const CheckoutModal = ({ isOpen, onClose, selectedPackage, onComplete }: CheckoutModalProps) => {
  const [plateNumber, setPlateNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit-card');
  
  // Credit Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [ccv, setCcv] = useState('');
  const [expiryMonth, setExpiryMonth] = useState('');
  const [expiryYear, setExpiryYear] = useState('');
  
  // Crypto fields
  const [cryptoNetwork, setCryptoNetwork] = useState('');
  const [cryptoAsset, setCryptoAsset] = useState('');
  const [copied, setCopied] = useState(false);
  
  // MFA states
  const [isMfaStep, setIsMfaStep] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(''); 
  const [paymentId, setPaymentId] = useState(''); 
  const [mfaInput, setMfaInput] = useState('');
  const [timer, setTimer] = useState(120);
  const [mfaError, setMfaError] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isMfaStep && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0 && isMfaStep) {
      toast({
        title: "Süre Doldu",
        description: "Doğrulama süresi doldu. İşlem iptal edildi.",
        variant: "destructive",
      });
      resetForm();
    }
    return () => clearInterval(interval);
  }, [isMfaStep, timer, toast]);

  const resetForm = () => {
    setPlateNumber('');
    setPaymentMethod('credit-card');
    setCardNumber('');
    setCardName('');
    setCcv('');
    setExpiryMonth('');
    setExpiryYear('');
    setCryptoNetwork('');
    setCryptoAsset('');
    setIsMfaStep(false);
    setGeneratedCode('');
    setPaymentId('');
    setMfaInput('');
    setTimer(120);
    setMfaError(false);
    setCopied(false);
  };

  const handleCopyWallet = async () => {
    await navigator.clipboard.writeText(WALLET_ADDRESS);
    setCopied(true);
    toast({
      title: "Kopyalandı",
      description: "Cüzdan adresi panoya kopyalandı.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const getCryptoAmount = () => {
    if (!selectedPackage || !cryptoAsset) return '0';
    const priceNum = parseFloat(selectedPackage.price.replace(/[^\d.]/g, ''));
    const rate = cryptoRates[cryptoAsset] || 1;
    return (priceNum * rate).toFixed(cryptoAsset === 'USDT' ? 2 : 6);
  };

  // --- GERÇEK API ÇAĞRISI (SUBMIT) ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const plateRegex = /^[0-9]{2}\s?[A-Z]{1,3}\s?[0-9]{2,4}$/i;
    if (!plateRegex.test(plateNumber.trim())) {
      toast({ title: "Geçersiz Plaka", variant: "destructive" });
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8080/api/checkout/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNumber: plateNumber,
          // DÜZELTME: title yerine id gönderiliyor
          packageId: selectedPackage?.id, 
          paymentMethod: paymentMethod === 'credit-card' ? 'CARD' : 'CRYPTO',
          details: {
            cardNumber: cardNumber.replace(/\s/g, ''),
            cardName: cardName,
            expiryDate: `${expiryMonth}/${expiryYear}`,
            cvv: ccv
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Ödeme başlatılamadı');
      }

      const data = await response.json();
      
      setPaymentId(data.paymentId);
      setGeneratedCode(data.mfaCode); 
      
      setIsMfaStep(true);
      setTimer(120);
      
      toast({
        title: "Banka Onayı",
        description: `Güvenlik kodunuz: ${data.mfaCode}`,
        duration: 8000,
      });

    } catch (error: any) {
      toast({
        title: "Hata",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // --- GERÇEK API ÇAĞRISI (VERIFY) ---
  const handleVerifyMFA = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:8080/api/checkout/verify-mfa', { // URL'i güncelledik
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: paymentId,
          code: mfaInput // Backend 'code' beklediği için 'code' olarak gönderiyoruz
        })
      });

      const data = await response.json(); // .text() yerine .json() kullanıyoruz

      // Backend'den gelen objenin içindeki status alanını kontrol ediyoruz
      if (data.status === "SUCCESS") {
        toast({
          title: "Başarılı",
          description: "Ödemeniz onaylandı, paketiniz tanımlandı.",
        });
        onComplete(plateNumber.toUpperCase());
        resetForm();
        onClose();
      } else {
        setMfaError(true);
        toast({ 
          title: "Hata", 
          description: data.message || "Doğrulama başarısız", 
          variant: "destructive" 
        });
      }
    } catch (error) {
      toast({ title: "Bağlantı Hatası", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length ? parts.join(' ') : value;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => String(currentYear + i));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        {!isMfaStep ? (
          <div className="animate-fade-up">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <CreditCard className="w-5 h-5 text-primary" />
                Satın Alma İşlemini Tamamla
              </DialogTitle>
              <DialogDescription>
                Araç plaka numaranızı ve ödeme bilgilerinizi girin.
              </DialogDescription>
            </DialogHeader>

            {selectedPackage && (
              <div className="bg-secondary/50 rounded-xl p-4 mb-4 mt-4 animate-scale-in">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Seçili Paket</p>
                    <p className="font-semibold text-foreground">{selectedPackage.title}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary">{selectedPackage.price}</p>
                    <p className="text-xs text-muted-foreground">/{selectedPackage.period}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="plate" className="text-sm font-medium">Plaka Numarası</Label>
                <div className="relative">
                  <Car className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="plate"
                    placeholder="34 ABC 123"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                    className="pl-12 uppercase tracking-widest font-mono"
                    maxLength={12}
                    required
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-medium">Ödeme Yöntemi</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('credit-card')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                      paymentMethod === 'credit-card' ? 'border-primary bg-primary/10 text-primary' : 'border-border'
                    }`}
                  >
                    <CreditCard className="w-5 h-5" />
                    <span className="font-medium">Kredi Kartı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('crypto')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                      paymentMethod === 'crypto' ? 'border-primary bg-primary/10 text-primary' : 'border-border'
                    }`}
                  >
                    <Bitcoin className="w-5 h-5" />
                    <span className="font-medium">Kripto</span>
                  </button>
                </div>
              </div>

              {paymentMethod === 'credit-card' && (
                <div className="space-y-4 p-4 bg-secondary/30 rounded-xl animate-fade-up">
                  <div className="space-y-2">
                    <Label htmlFor="cardNumber">Kart Numarası</Label>
                    <Input
                      id="cardNumber"
                      placeholder="1234 5678 9012 3456"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      maxLength={19}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cardName">Kart Üzerindeki İsim</Label>
                    <Input
                      id="cardName"
                      placeholder="AD SOYAD"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <Select value={expiryMonth} onValueChange={setExpiryMonth}>
                      <SelectTrigger><SelectValue placeholder="Ay" /></SelectTrigger>
                      <SelectContent>{months.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                    <Select value={expiryYear} onValueChange={setExpiryYear}>
                      <SelectTrigger><SelectValue placeholder="Yıl" /></SelectTrigger>
                      <SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                    <Input
                      placeholder="CCV"
                      value={ccv}
                      onChange={(e) => setCcv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      maxLength={4}
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'crypto' && (
                <div className="space-y-4 p-4 bg-secondary/30 rounded-xl">
                  <div className="grid grid-cols-2 gap-3">
                    <Select value={cryptoNetwork} onValueChange={setCryptoNetwork}>
                      <SelectTrigger><SelectValue placeholder="Ağ" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="erc20">ERC-20</SelectItem>
                        <SelectItem value="trc20">TRC-20</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={cryptoAsset} onValueChange={setCryptoAsset}>
                      <SelectTrigger><SelectValue placeholder="Varlık" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USDT">USDT</SelectItem>
                        <SelectItem value="BTC">BTC</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1">İptal</Button>
                <Button type="submit" variant="hero" className="flex-1" disabled={isLoading}>
                  {isLoading ? "İşleniyor..." : "Devam Et"}
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="animate-fade-up">
            <DialogHeader className="text-center">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
              <DialogTitle>Doğrulama Kodu</DialogTitle>
            </DialogHeader>

            <div className="mt-6 space-y-6">
              <div className="flex justify-center">
                <span className="font-mono text-lg font-semibold bg-muted px-4 py-2 rounded-full">{formatTime(timer)}</span>
              </div>

              <div className="flex justify-center">
                <InputOTP maxLength={6} value={mfaInput} onChange={(val) => { setMfaInput(val); setMfaError(false); }}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map(i => <InputOTPSlot key={i} index={i} className={mfaError ? 'border-destructive' : ''} />)}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={resetForm} className="flex-1">İptal</Button>
                <Button variant="hero" onClick={handleVerifyMFA} className="flex-1" disabled={isLoading || mfaInput.length !== 6}>
                  {isLoading ? "Doğrulanıyor..." : "Doğrula"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CheckoutModal;