import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme, type ThemeMode } from '@/hooks/useTheme';

const NEXT_THEME: Record<ThemeMode, ThemeMode> = {
  light: 'dark',
  dark: 'system',
  system: 'light',
};

const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Light theme',
  dark: 'Dark theme',
  system: 'System theme',
};

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={`Switch theme (current: ${THEME_LABELS[theme]})`}
      title={THEME_LABELS[theme]}
      onClick={() => setTheme(NEXT_THEME[theme])}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
