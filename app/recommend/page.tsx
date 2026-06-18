import { PreferenceForm } from "@/components/recommend/preference-form";

export default function RecommendPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">周末自驾推荐</h1>
        <p className="text-muted-foreground">填写你的偏好，我们从上海周边目的地中为你智能匹配</p>
      </div>
      <PreferenceForm />
    </div>
  );
}
