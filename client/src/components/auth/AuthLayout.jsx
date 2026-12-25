import { Link } from 'react-router-dom';
import BazaarStreet from '../landing/BazaarStreet';

// The form on one side and the bazaar street from the landing page on the other
export default function AuthLayout({ title, description, footer, children }) {
  return (
    <div className="min-h-screen bg-white text-street-ink lg:grid lg:grid-cols-[5fr_6fr]">
      <div className="hidden lg:flex sticky top-0 h-screen flex-col justify-end items-center overflow-hidden bg-street-sky">
        <BazaarStreet className="block flex-none h-auto w-[max(100%,1150px)]" />
      </div>

      <main className="min-h-screen flex flex-col">
        <div className="bg-street-sky lg:bg-transparent w-full lg:max-w-xl lg:mx-auto px-6 sm:px-10 py-4 lg:pt-10">
          <Link to="/" className="inline-block">
            <img src="/logo.svg" alt="VYNORA home" className="h-9" />
          </Link>
        </div>
        <div className="flex-1 w-full max-w-xl mx-auto px-6 sm:px-10 py-10 lg:py-8 lg:flex lg:flex-col lg:justify-center">
          <h1 className="font-display font-extrabold text-[40px] sm:text-5xl leading-[1.05] tracking-tight text-balance">{title}</h1>
          {description && <p className="mt-2 text-lg leading-snug">{description}</p>}
          <div className="mt-7">{children}</div>
          {footer && <p className="mt-7 text-base">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
