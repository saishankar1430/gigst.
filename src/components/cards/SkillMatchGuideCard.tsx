import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { GigCategory } from '../../types/gigst';

const SKILL_PROMPTS: Array<{ label: string; category: GigCategory }> = [
  { label: 'Reels', category: 'Video editing' },
  { label: 'Canva', category: 'Design' },
  { label: 'Code', category: 'Development' },
  { label: 'Writing', category: 'Content writing' },
];

export function SkillMatchGuideCard({
  onSelectCategory,
}: {
  onSelectCategory?: (category: GigCategory) => void;
}) {
  const [active, setActive] = useState<string>('Reels');
  const navigate = useNavigate();

  const handleSelect = (label: string, category: GigCategory) => {
    setActive(label);
    if (onSelectCategory) {
      onSelectCategory(category);
    } else {
      navigate('/student/gigs');
    }
  };

  return (
    <section className="card-solo rounded-2xl p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-4">
        <div className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#F6F5F2]">
          Quick Skill Finder
        </div>

        <div className="inline-flex px-3.5 py-2 rounded-full bg-[#22252B] border border-[#F6F5F2]/10 text-xs font-medium text-[#D6D8DF]">
          What do you enjoy doing?
        </div>

        <div className="flex flex-wrap gap-2">
          {SKILL_PROMPTS.map((item) => {
            const isSelected = active === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSelect(item.label, item.category)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F04452]/18 border-[#F04452] text-[#F6F5F2]'
                    : 'bg-[#101114]/60 border-[#F6F5F2]/14 text-[#A5A8B0] hover:text-[#F6F5F2] hover:border-[#F6F5F2]/28'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-3 border-t border-[#F6F5F2]/8">
        <span className="px-2.5 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/10 text-[11px] text-[#A5A8B0]">
          Zero-Exp Friendly
        </span>
        <span className="px-2.5 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/10 text-[11px] text-[#A5A8B0]">
          No Resume Needed
        </span>
        <span className="px-2.5 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/10 text-[11px] text-[#A5A8B0]">
          Fast Turnaround
        </span>
      </div>
    </section>
  );
}
