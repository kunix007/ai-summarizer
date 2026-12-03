"use client";

/**
 * Sign-in stays a disabled note until the owner connects Google.
 * No start link and no shipsite login mark while the site launches free first.
 */
export function SignInControl({ className = "btn" }: { className?: string }) {
  return (
    <button type="button" className={className} disabled>
      Sign-in coming soon
    </button>
  );
}
