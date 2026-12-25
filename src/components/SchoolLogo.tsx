interface SchoolLogoProps {
  className?: string;
}

export function SchoolLogo({ className }: SchoolLogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M20 3L6 8.5V19.5C6 28.2 12 35.1 20 37.5C28 35.1 34 28.2 34 19.5V8.5L20 3Z"
        fill="#0369A1"
        stroke="#0284C7"
        strokeWidth="1.5"
      />
      <path
        d="M20 7L9.5 11.2V19.5C9.5 26.2 14 31.6 20 33.6C26 31.6 30.5 26.2 30.5 19.5V11.2L20 7Z"
        fill="#FFFFFF"
      />
      <path
        d="M13.5 16.5C15.8 15.6 18.2 16 20 17.4C21.8 16 24.2 15.6 26.5 16.5V25.5C24.2 24.6 21.8 25 20 26.4C18.2 25 15.8 24.6 13.5 25.5V16.5Z"
        fill="#0369A1"
      />
      <path d="M20 17.4V26.4" stroke="#FFFFFF" strokeWidth="1.4" />
      <circle cx="20" cy="12.5" r="1.8" fill="#0369A1" />
    </svg>
  );
}
