export default function CustomerLayout({ children }: LayoutProps<"/s/[shop]">) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-md bg-white shadow-[0_0_60px_-20px_rgba(20,32,26,0.25)]">
      {children}
    </div>
  );
}
