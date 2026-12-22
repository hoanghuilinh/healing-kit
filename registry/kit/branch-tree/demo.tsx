import { BranchTree, type BranchTreeProps } from "@/components/ui/branch-tree";

const files = [
  {
    id: "book",
    name: "field-guide",
    children: [
      {
        id: "chapters",
        name: "chapters",
        children: [
          { id: "ponds", name: "01-ponds.md" },
          { id: "hedges", name: "02-hedges.md" },
          { id: "walls", name: "03-old-walls.md" },
        ],
      },
      {
        id: "plates",
        name: "plates",
        children: [
          { id: "newt", name: "newt.png" },
          { id: "swift", name: "swift.png" },
        ],
      },
      { id: "drafts", name: "drafts", children: [] },
      { id: "index", name: "index.md" },
      { id: "sources", name: "sources.bib" },
    ],
  },
  { id: "letters", name: "letters", children: [{ id: "printer", name: "to-the-printer.txt" }] },
  { id: "todo", name: "todo.txt" },
];

export default function BranchTreeDemo(props: Partial<BranchTreeProps>) {
  return (
    <div className="flex min-h-svh justify-center p-6 pt-10">
      <div className="w-full max-w-xs">
        <h2 className="mb-3 px-2 font-semibold">Files</h2>
        <BranchTree label="Files" defaultItems={files} defaultOpen={["book", "chapters", "plates"]} defaultSelected="walls" {...props} />
      </div>
    </div>
  );
}
