export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}
export function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7L12 2Z" />
    </svg>
  );
}
export function CategoryIcon({ category }: { category: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {category === 'electronics' ? (
        <>
          <rect x="7" y="9" width="34" height="25" rx="3" />
          <path d="M18 40h12m-6-6v6M12 29h24" />
        </>
      ) : category === 'jewelery' ? (
        <>
          <path d="m8 16 8-8h16l8 8-16 25L8 16Zm0 0h32M16 8l8 33 8-33M16 16l8-8 8 8" />
        </>
      ) : (
        <>
          <path d="m17 8-11 8 7 9 4-3v19h14V22l4 3 7-9-11-8c-2 7-12 7-14 0Z" />
        </>
      )}
    </svg>
  );
}
