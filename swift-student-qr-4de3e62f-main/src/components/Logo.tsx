import { QrCode } from "lucide-react";

export const Logo = () => {
  return (
    <div className="flex items-center gap-2">
      <QrCode className="h-8 w-8 text-primary" />
      <span className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
        QwikAttend
      </span>
    </div>
  );
};
