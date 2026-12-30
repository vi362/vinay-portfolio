import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SkillItem, SoftSkillItem } from '../../types/portfolio';
import { DynamicIcon } from '../common/IconMap';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

export function SkillsSection({
  skills,
  softSkills,
}: {
  skills: SkillItem[];
  softSkills: SoftSkillItem[];
}) {
  const reduce = useReducedMotion();

  const grouped = useMemo(() => {
    const map = new Map<string, { category: string; iconKey: string; items: SkillItem[] }>();
    for (const skill of skills) {
      const existing = map.get(skill.category);
      if (existing) {
        existing.items.push(skill);
      } else {
        map.set(skill.category, {
          category: skill.category,
          iconKey: skill.iconKey || 'code',
          items: [skill],
        });
      }
    }
    return Array.from(map.values());
  }, [skills]);

  const categories = useMemo(
    () => ['All', ...grouped.map((g) => g.category)],
    [grouped]
  );

  const [selected, setSelected] = useState('All');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

  const visibleGroups = useMemo(
    () => (selected === 'All' ? grouped : grouped.filter((g) => g.category === selected)),
    [grouped, selected]
  );

  const visibleCount = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.items.length, 0),
    [visibleGroups]
  );

  const allExpanded =
    visibleGroups.length > 0 && visibleGroups.every((g) => Boolean(openCategories[g.category]));

  const handleSelectCategory = (cat: string) => {
    setSelected(cat);
    if (cat !== 'All') {
      setOpenCategories((prev) => ({ ...prev, [cat]: true }));
    }
  };

  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleAll = () => {
    const nextValue = !allExpanded;
    const next: Record<string, boolean> = { ...openCategories };
    for (const g of visibleGroups) {
      next[g.category] = nextValue;
    }
    setOpenCategories(next);
  };

  return (
    <section id="skills" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="skills">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Technical Skills
              </h2>
              <p className="mt-2 text-sm text-muted max-w-2xl">
                Languages, Java &amp; Spring ecosystem, AI engineering, databases, security, messaging, testing, system design, cloud, and tools. Click any category to expand.
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <p className="text-xs text-muted tabular-nums whitespace-nowrap">
                {visibleCount} {visibleCount === 1 ? 'skill' : 'skills'} across {visibleGroups.length}{' '}
                {visibleGroups.length === 1 ? 'category' : 'categories'}
              </p>
              <button
                type="button"
                onClick={toggleAll}
                className="px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap cursor-pointer"
              >
                {allExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            </div>
          </div>

          {/* Functional category dropdown filter + quick filter pills */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="sr-only" htmlFor="skills-category-select">
              Select skill category
            </label>
            <select
              id="skills-category-select"
              value={selected}
              onChange={(e) => handleSelectCategory(e.target.value)}
              className="sm:w-72 px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-medium text-ink focus:border-accent focus:outline-none cursor-pointer"
            >
              {categories.map((cat) => {
                const count =
                  cat === 'All'
                    ? skills.length
                    : grouped.find((g) => g.category === cat)?.items.length ?? 0;
                return (
                  <option key={cat} value={cat}>
                    {cat === 'All' ? `All Categories (${count} skills)` : `${cat} (${count})`}
                  </option>
                );
              })}
            </select>
            {selected !== 'All' && (
              <button
                type="button"
                onClick={() => setSelected('All')}
                className="self-start sm:self-auto px-3 py-2 rounded-lg border border-line text-xs font-medium text-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                Show all categories
              </button>
            )}
          </div>

          {/* Collapsible dropdown accordions for each skill category */}
          <div className="mt-6 space-y-3">
            {visibleGroups.map((group) => {
              const isOpen = selected !== 'All' ? true : Boolean(openCategories[group.category]);
              return (
                <article
                  key={group.category}
                  className="rounded-2xl border border-line bg-surface overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(group.category)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-subtle/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <DynamicIcon name={group.iconKey} className="w-4 h-4 text-accent shrink-0" />
                      <h3 className="font-display text-sm sm:text-base font-bold text-ink truncate">
                        {group.category}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs text-muted tabular-nums whitespace-nowrap">
                        {group.items.length} {group.items.length === 1 ? 'skill' : 'skills'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-muted transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-accent' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={reduce ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={reduce ? undefined : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                        className="overflow-hidden border-t border-line"
                      >
                        <ul className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
                          {group.items.map((skill) => (
                            <li
                              key={skill.id}
                              className="flex items-start gap-2.5 text-sm text-ink/90 leading-snug"
                            >
                              <span
                                className="mt-1.5 w-1.5 h-1.5 rounded-full bg-accent/80 shrink-0"
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <span className="font-medium text-ink">{skill.name}</span>
                                {skill.description && (
                                  <p className="mt-0.5 text-xs text-muted leading-relaxed">
                                    {skill.description}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </SectionReveal>

        {/* Soft Skills */}
        {softSkills.length > 0 && (
          <SectionReveal className="mt-20 pt-16 border-t border-line">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Soft Skills
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Core collaboration, communication, and engineering problem-solving habits.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
              {softSkills.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24), ease: EASE_SMOOTH }}
                  className="flex items-start gap-3"
                >
                  <div className="mt-0.5 text-accent shrink-0">
                    <DynamicIcon name={item.iconKey} className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-ink">{item.name}</h3>
                    <p className="mt-1 text-sm text-muted leading-relaxed">{item.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </SectionReveal>
        )}
      </div>
    </section>
  );
}
