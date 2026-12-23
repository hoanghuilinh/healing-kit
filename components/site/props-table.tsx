export interface PropRow {
  name: string;
  type: string;
  required?: boolean;
  description: string;
  default?: string;
}

export function PropsTable({ name, props }: { name: string; props: PropRow[] }) {
  return (
    <section className="overflow-x-auto" tabIndex={0} aria-label={name}>
      <table className="w-full min-w-xl border-collapse text-left text-label">
        <caption className="pb-3 text-left font-mono font-medium">{name}</caption>
        <thead className="text-muted-foreground">
          <tr>
            {["Prop", "Type", "Default", "What it does"].map((title) => (
              <th key={title} scope="col" className="border-b py-2 pr-6 font-normal">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.map((prop) => (
            <tr key={prop.name} className="align-top">
              <th scope="row" className="border-b py-3 pr-6 font-mono font-medium">{prop.name}{prop.required && <span className="font-sans font-normal text-muted-foreground"> required</span>}</th>
              <td className="max-w-72 border-b py-3 pr-6 font-mono text-muted-foreground">{prop.type}</td>
              <td className="max-w-48 border-b py-3 pr-6 font-mono break-words">{prop.default ?? ""}</td>
              <td className="max-w-md border-b py-3">{prop.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
