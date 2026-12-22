import { TagInput, type TagInputProps } from "@/components/ui/tag-input";

const crafts = ["Ceramics", "Glazing", "Gốm Bát Tràng", "Kiln firing", "Wheel throwing", "Slip casting", "Raku", "Stoneware", "Porcelain", "Hand building", "Kintsugi"];

export default function TagInputDemo(props: Partial<TagInputProps>) {
  return (
    <div className="flex min-h-svh justify-center px-5 pt-[14svh]">
      <div className="w-full max-w-md">
        <label htmlFor="skills" className="text-lg font-semibold">
          What do you teach?
        </label>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">Students find your class by these words. Paste a list to add several.</p>
        <TagInput id="skills" aria-label="What do you teach?" defaultValue={["Stoneware", "Gốm Bát Tràng", "Glazing"]} suggestions={crafts} {...props} />
      </div>
    </div>
  );
}
