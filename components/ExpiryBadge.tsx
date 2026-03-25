import { getDaysRemaining, getExpiryStatus } from "@/lib/utils";

interface Props {
  expiryDate: string;
}

export default function ExpiryBadge({ expiryDate }: Props) {
  const days = getDaysRemaining(expiryDate);
  const status = getExpiryStatus(expiryDate);

  const styles = {
    expired: "bg-red-100 text-red-600 border border-red-200",
    warning: "bg-amber-100 text-amber-600 border border-amber-200",
    safe: "bg-green-100 text-green-600 border border-green-200",
  };

  const label =
    days < 0
      ? `Expired ${Math.abs(days)}d ago`
      : days === 0
      ? "Expires today!"
      : `${days}d left`;

  return (
    <span
      className={`text-xs font-mono font-bold px-2 py-1 rounded-full whitespace-nowrap ${styles[status]}`}
    >
      {label}
    </span>
  );
}