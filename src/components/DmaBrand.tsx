import walabiLogo from "@/assets/walabi-logo.png";

export function DmaBrand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`dma-brand-lockup${compact ? " dma-brand-compact" : ""}`} aria-label="WALABI Digital Maturity Assessment">
      <img className="dma-brand-image" src={walabiLogo} alt="WALABI" />
      {!compact && <div className="dma-brand-copy"><span>Digital Maturity Assessment</span></div>}
    </div>
  );
}