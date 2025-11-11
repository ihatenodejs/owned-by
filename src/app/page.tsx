import { TbWorld, TbRss, TbBrandGithub } from 'react-icons/tb';
import { siteConfig } from '@/config';

const iconMap = {
  website: TbWorld,
  blog: TbRss,
  github: TbBrandGithub,
};

export default function Home() {
  return (
    <div className='flex items-center justify-center min-h-screen bg-slate-900'>
      <div className='bg-white/10 backdrop-blur-md border border-white/20 rounded-lg p-8 max-w-4xl'>
        <h1 className='text-white text-3xl'>{siteConfig.content.heading}</h1>
        {siteConfig.content.paragraphs.map((paragraph, index) => (
          <p key={index} className='text-white mt-4'>
            {paragraph}
          </p>
        ))}
        <p className='text-white mt-4'>
          If you have any questions, feel free to reach out to me at{' '}
          <a
            href={`mailto:${siteConfig.owner.email}`}
            className='text-blue-500'
          >
            {siteConfig.owner.email}
          </a>
        </p>
        <div className='flex flex-col sm:flex-row items-center justify-center gap-4 mt-8'>
          {siteConfig.links.map((link, index) => {
            const Icon = iconMap[link.icon];
            return (
              <a
                key={index}
                href={link.url}
                className='w-full sm:w-auto flex items-center justify-center bg-slate-500 text-white px-4 py-2 rounded-lg hover:bg-slate-600 transition-all'
              >
                <Icon size={18} className='shrink-0 mr-2' />
                <span className='whitespace-nowrap'>{link.label}</span>
              </a>
            );
          })}
        </div>
      </div>
      <div className='absolute bottom-4 right-4 text-white text-xs'>
        <p>
          {siteConfig.footer.text}{' '}
          <a
            href={siteConfig.footer.linkUrl}
            className='text-blue-500 hover:text-blue-600 transition-all'
          >
            {siteConfig.footer.linkText}
          </a>
        </p>
      </div>
    </div>
  );
}
