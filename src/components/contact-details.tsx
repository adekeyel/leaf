export const CONTACT = {
  phone: "07067755717",
  address: "No 26 along sharp corner hotel, Oremeta Unity, Igode, Adamo.",
  cac: "9820418",
  info: "info@4go.com.ng",
  admin: "admin@4go.com.ng",
  careers: "careers@4go.com.ng",
};

export const mail = (address: string) => (
  <a href={`mailto:${address}`} className="underline underline-offset-2">{address}</a>
);

/** Company contact block used on the contact, support, help and careers pages. */
export function ContactDetails() {
  const rows: Array<[string, React.ReactNode]> = [
    ["Phone", <a href={`tel:${CONTACT.phone}`} className="underline underline-offset-2">{CONTACT.phone}</a>],
    ["General enquiries", mail(CONTACT.info)],
    ["Accounts, privacy and abuse reports", mail(CONTACT.admin)],
    ["Careers", mail(CONTACT.careers)],
    ["Office", CONTACT.address],
    ["CAC Reg. No.", CONTACT.cac],
  ];
  return (
    <section className="container-leaf py-10">
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl">Contact 4GO Technology LTD</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}
