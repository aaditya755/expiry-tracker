import Link from "next/link";

interface Props {
  active: "home" | "scan" | "products" | "settings";
}

export default function BottomNav({ active }: Props) {
  const tabs = [
    { key: "home", label: "Home", href: "/", icon: "🏠" },
    { key: "scan", label: "Scan", href: "/scan", icon: "📷" },
    { key: "products", label: "Products", href: "/products", icon: "📦" },
    { key: "settings", label: "Settings", href: "/settings", icon: "⚙️" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 shadow-lg z-50">
      <div className="flex items-center justify-around px-2 py-2">
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          return (
            <Link key={tab.key} href={tab.href} className="flex-1">
              <div className="flex flex-col items-center gap-1 py-1">
                <div
                  className={`text-2xl transition-transform ${
                    isActive ? "scale-110" : "scale-100"
                  }`}
                >
                  {tab.icon}
                </div>
                <span
                  className={`text-[10px] font-semibold ${
                    isActive ? "text-[#F5A623]" : "text-slate-400"
                  }`}
                >
                  {tab.label}
                </span>
                {isActive && (
                  <div className="w-4 h-0.5 bg-[#F5A623] rounded-full" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}