import { Logo } from "./Logo";

interface HeaderProps {
  title?: string;
}

export const Header = ({ title }: HeaderProps) => {
  return (
    <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Logo />
        {title && <h1 className="text-lg font-semibold text-foreground">{title}</h1>}
      </div>
    </header>
  );
};
