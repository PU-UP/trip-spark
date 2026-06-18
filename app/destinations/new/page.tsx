import { DestinationKeywordForm } from "@/components/destinations/destination-keyword-form";

export default function NewDestinationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">新增目的地</h1>
        <p className="text-muted-foreground">输入关键词，从小红书攻略自动汇总生成目的地</p>
      </div>
      <DestinationKeywordForm />
    </div>
  );
}
