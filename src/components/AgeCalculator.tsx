import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { DobInput } from '@/components/DobInput';
import { useAgeCalculator } from '@/hooks/useAgeCalculator';
import { useAnalytics } from '@/hooks/useAnalytics';
import { CalendarIcon, ClockIcon } from 'lucide-react';
import PageTagline from '@/components/PageTagline';

interface AgeCalculatorProps {
  onBirthDateChange?: (date: Date | null) => void;
  initialDate?: Date | null;
  lang?: 'en' | 'hi';
}

const CounterCard = ({ value, label, unit }: { value: number; label: string; unit?: string }) => (
  <div className="glass-card p-4 text-center animate-fade-in-up">
    <div className="text-2xl md:text-3xl font-bold gradient-text-primary mb-1 animate-counter-tick">
      {value.toLocaleString()}{unit}
    </div>
    <div className="text-sm text-muted-foreground">{label}</div>
  </div>
);

export const AgeCalculator = ({ onBirthDateChange, initialDate, lang = 'en' }: AgeCalculatorProps) => {
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const [birthDate, setBirthDate] = useState<Date | null>(initialDate || null);
  const ageData = useAgeCalculator(birthDate);
  const { trackFeatureUse } = useAnalytics();
  const hasTrackedCalculation = useRef(false);

  // Set initial date value for input field
  useEffect(() => {
    if (initialDate) setBirthDate(initialDate);
  }, [initialDate]);

  const handleDob = (newDate: Date | null) => {
    setBirthDate(newDate);
    onBirthDateChange?.(newDate);

    // Track feature usage when user calculates age
    if (newDate && !hasTrackedCalculation.current) {
      hasTrackedCalculation.current = true;
      trackFeatureUse('age_calculator', {
        action: 'calculate',
        has_result: true
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-4 animate-fade-in-up">
        <div className="flex items-center justify-center gap-2 mb-2">
          <ClockIcon className="h-8 w-8 text-primary animate-pulse-glow" />
        </div>
        {/* Part AO: h2 — this widget is always embedded under a page-level <h1>, so it must
            not introduce a second <h1> (single-h1 SEO rule). */}
        <h2 className="text-4xl md:text-6xl font-bold gradient-text-primary">
          {L('Age Calculator', 'उम्र कैलकुलेटर')}
        </h2>
        {lang === 'en' && <PageTagline />}
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          {L('Discover your precise age and see the time ticking by in real-time', 'अपनी सही उम्र जानें और समय को हर सेकंड चलते देखें')}
        </p>
      </div>

      {/* Date Input */}
      <Card className="glass-card p-6 max-w-md mx-auto">
        <div className="space-y-2">
          <Label htmlFor="dob-day" className="text-base font-semibold flex items-center gap-2">
            <CalendarIcon className="h-4 w-4" />
            {L('Enter Your Birth Date', 'अपनी जन्म तारीख़ डालें')}
          </Label>
          <DobInput label="" onValidChange={handleDob} value={initialDate ? { day: String(initialDate.getDate()).padStart(2, '0'), month: String(initialDate.getMonth() + 1).padStart(2, '0'), year: String(initialDate.getFullYear()) } : undefined} />
        </div>
      </Card>

      {/* Age Display */}
      {ageData && (
        <div className="space-y-8">
          {/* Main Age */}
          <div className="text-center">
            <div className="text-6xl md:text-8xl font-bold gradient-text-primary mb-2 animate-counter-tick">
              {ageData.years}
            </div>
            <div className="text-2xl text-muted-foreground">
              {L('Years Old', 'साल')}
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <CounterCard value={ageData.years} label={L('Years', 'साल')} />
            <CounterCard value={ageData.months} label={L('Months', 'महीने')} />
            <CounterCard value={ageData.days} label={L('Days', 'दिन')} />
            <CounterCard value={ageData.hours} label={L('Hours', 'घंटे')} />
            <CounterCard value={ageData.minutes} label={L('Minutes', 'मिनट')} />
            <CounterCard value={ageData.seconds} label={L('Seconds', 'सेकंड')} />
          </div>

          {/* Total Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <CounterCard value={ageData.totalDays} label={L('Total Days Lived', 'कुल दिन')} />
            <CounterCard value={ageData.totalHours} label={L('Total Hours', 'कुल घंटे')} />
            <CounterCard value={ageData.totalMinutes} label={L('Total Minutes', 'कुल मिनट')} />
            <CounterCard value={ageData.totalSeconds} label={L('Total Seconds', 'कुल सेकंड')} />
          </div>
        </div>
      )}

      {!ageData && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4 animate-float">⏰</div>
          <p className="text-xl text-muted-foreground">
            {L('Enter your birth date to see the magic happen!', 'अपनी जन्म तारीख़ डालें और तुरंत नतीजा देखें।')}
          </p>
        </div>
      )}
    </div>
  );
};