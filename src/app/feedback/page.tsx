import { getCustomerFeedback } from "@/lib/db";
import { FeedbackList } from "./feedback-list";

export const dynamic = "force-dynamic";

interface Feedback {
  id: number;
  date: string;
  customer_name: string;
  channel: string;
  category: string;
  sentiment: string;
  content: string;
  status: string;
}

export default function FeedbackPage() {
  const feedback = getCustomerFeedback() as Feedback[];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Customer Feedback</h1>
        <p className="text-gray-500 mt-1">What customers are saying</p>
      </div>

      <FeedbackList feedback={feedback} />
    </div>
  );
}
