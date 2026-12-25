import { Link } from 'react-router-dom';

export default function ContractLink({ item }) {
  return (
    <Link to={`/collaborations/${item.collaboration_id}`} className="font-semibold text-brand-600 underline">
      {item.campaign_title}
    </Link>
  );
}
