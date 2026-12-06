/** Re-created on every screen change, so each screen slides in gently like a native app. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-screen">{children}</div>;
}
