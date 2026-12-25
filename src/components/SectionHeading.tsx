import { Sparkles } from 'lucide-react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
  light?: boolean;
}

export default function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  light = false,
}: SectionHeadingProps) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <div className={`eyebrow ${align === 'center' ? 'justify-center' : ''} ${light ? 'text-gold-300' : 'text-gold-600'}`}>
        <Sparkles className="h-3.5 w-3.5" />
        <span>{eyebrow}</span>
      </div>
      <h2
        className={`mt-3 font-serif text-4xl font-semibold leading-tight sm:text-5xl ${
          light ? 'text-white' : 'text-navy-900'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-sm leading-relaxed sm:text-base ${light ? 'text-ivory-200/80' : 'text-navy-600'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
