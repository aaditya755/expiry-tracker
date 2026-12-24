import BottomNav from "./BottomNav";

interface Props {
  error: string;
  onRetry: () => void;
  active: React.ComponentProps<typeof BottomNav>["active"];
}

/** Shown in place of a page while its data loads, or if loading failed. */
export default function PageStatus({ error, onRetry, active }: Props) {
  return (
    <div className="min-h-screen bg-[#FDFAF5] flex flex-col items-center justify-center px-4 pb-24 text-center">
      {error ? (
        <>
          <p role="alert" className="text-slate-500 font-semibold">
            {error}
          </p>
          <button
            onClick={onRetry}
            className="mt-4 bg-[#F5A623] text-white font-bold px-6 py-3 rounded-2xl"
          >
            Try again
          </button>
        </>
      ) : (
        <p className="text-slate-400 text-sm">Loading...</p>
      )}
      <BottomNav active={active} />
    </div>
  );
}
