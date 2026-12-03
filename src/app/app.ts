import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  NgZone,
  OnDestroy,
  signal,
  ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MyEmail } from './my-email';

type FocusArea = 'Clarity' | 'Connection' | 'Momentum';
type ProjectCategory = 'Positioning' | 'Messaging' | 'Brand expression';
type ProjectFilter = 'All' | ProjectCategory;
type ProjectView = 'product' | 'architecture' | 'challenge';
type AudienceMode = 'hiring' | 'client';
type AccentChoice = 'ochre' | 'clay' | 'sage';
type DialogPanel = 'commands' | 'project' | 'build' | null;
type CommandId = 'work' | 'signal' | 'sandbox' | 'contact' | 'build' | 'copy-link' | 'resume';
type WeatherStage = 'prompt' | 'sunny' | 'sunny-message' | 'snowing' | 'snow-message' | 'dismissed';
type SignalTopic = 'idea' | 'challenge' | 'change';
type SignalEnergy = 'quiet' | 'spark' | 'unsure';
type SignalNeed = 'clarity' | 'connection' | 'momentum';

interface FocusTheme {
  number: string;
  title: string;
  description: string;
  category: FocusArea;
  icon: string;
}

interface DemoProject {
  id: string;
  title: string;
  category: ProjectCategory;
  description: string;
  tags: string[];
  product: string;
  architecture: string[];
  challenge: string;
  hiringAngle: string;
  clientAngle: string;
  featured?: boolean;
}

interface PaletteOption {
  id: AccentChoice;
  label: string;
  color: string;
}

interface PaletteCommand {
  id: CommandId;
  label: string;
  hint: string;
  keywords: string;
  disabled?: boolean;
}

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly zone = inject(NgZone);
  private revealObserver?: IntersectionObserver;
  private revealMutationObserver?: MutationObserver;
  private companionClimber?: HTMLElement;
  private scrollFrame?: number;
  private readonly handleCompanionScroll = (): void => {
    if (typeof window.requestAnimationFrame !== 'function') {
      this.updateCompanionPosition();
      return;
    }

    if (this.scrollFrame !== undefined) {
      return;
    }

    this.scrollFrame = window.requestAnimationFrame(() => {
      this.scrollFrame = undefined;
      this.updateCompanionPosition();
    });
  };

  @ViewChild('infoDialog') private infoDialog?: ElementRef<HTMLDialogElement>;
  @ViewChild('projectSearch') private projectSearchInput?: ElementRef<HTMLInputElement>;

  protected readonly linkedInUrl = 'https://www.linkedin.com/in/soniaspecialist';
  protected readonly lightMode = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly activeFilter = signal<'All' | FocusArea>('All');
  protected readonly formStatus = signal('');
  protected readonly copyStatus = signal('');
  protected readonly starterIndex = signal(-1);
  protected readonly starterStatus = signal('');
  protected readonly activeProjectFilter = signal<ProjectFilter>('All');
  protected readonly projectQuery = signal('');
  protected readonly audienceMode = signal<AudienceMode>('hiring');
  protected readonly accentChoice = signal<AccentChoice>('ochre');
  protected readonly signalTopic = signal<SignalTopic>('idea');
  protected readonly signalEnergy = signal<SignalEnergy>('spark');
  protected readonly signalNeed = signal<SignalNeed>('clarity');
  protected readonly signalGenerated = signal(false);
  protected readonly dialogPanel = signal<DialogPanel>(null);
  protected readonly selectedProject = signal<DemoProject | null>(null);
  protected readonly projectView = signal<ProjectView>('product');
  protected readonly commandQuery = signal('');
  protected readonly weatherStage = signal<WeatherStage>('prompt');
  protected readonly snowflakes = Array.from({ length: 72 }, (_, index) => ({
    left: `${(index * 37) % 97}%`,
    delay: `-${(index % 14) * 0.12}s`,
    duration: `${2.8 + (index % 8) * 0.26}s`,
    size: `${2 + (index % 6)}px`,
    drift: `${(index % 2 === 0 ? 1 : -1) * (18 + (index % 7) * 7)}px`,
    blur: `${(index % 4) * 0.35}px`,
    opacity: `${0.45 + (index % 5) * 0.1}`,
  }));
  private weatherTimer?: ReturnType<typeof setTimeout>;

  email = inject(MyEmail)

  protected readonly filters = ['All', 'Clarity', 'Connection', 'Momentum'] as const;
  protected readonly projectFilters = ['All', 'Positioning', 'Messaging', 'Brand expression'] as const;
  protected readonly projectViews = [
    { id: 'product', label: 'Brand lens' },
    { id: 'architecture', label: 'Strategic lens' },
    { id: 'challenge', label: 'Where to begin' },
  ] as const;
  protected readonly accentOptions: PaletteOption[] = [
    { id: 'ochre', label: 'Warm ochre', color: '#d5a679' },
    { id: 'clay', label: 'Soft clay', color: '#d5846c' },
    { id: 'sage', label: 'Quiet sage', color: '#9bb898' },
  ];

  protected readonly commands: PaletteCommand[] = [
    { id: 'work', label: 'Explore brand exercises', hint: 'Find a prompt for your brand or next move', keywords: 'projects portfolio strategy messaging growth' },
    { id: 'signal', label: 'Check in on your brand', hint: 'Find a useful conversation starter for your team', keywords: 'brand strategy prompt clarity team' },
    { id: 'sandbox', label: 'Explore brand expression', hint: 'Try a few different brand moods', keywords: 'brand color accent expression studio' },
    { id: 'contact', label: 'Talk about your brand', hint: 'Jump to the contact form', keywords: 'contact message email fractional cmo' },
    { id: 'build', label: 'How this portfolio was built', hint: 'Open the technical notes', keywords: 'stack angular architecture accessibility performance' },
    { id: 'copy-link', label: 'Copy LinkedIn profile link', hint: 'Copy Sonia’s profile URL', keywords: 'linkedin social copy profile' },
    { id: 'resume', label: 'Résumé PDF', hint: 'Unavailable until a real PDF is added and linked', keywords: 'resume cv download', disabled: true },
  ];

  protected readonly filteredCommands = computed(() => {
    const query = this.commandQuery().trim().toLowerCase();
    return query
      ? this.commands.filter((command) =>
        `${command.label} ${command.hint} ${command.keywords}`.toLowerCase().includes(query),
      )
      : this.commands;
  });

  protected readonly signalResult = computed(() => {
    const topic = this.signalTopic();
    const energy = this.signalEnergy();
    const need = this.signalNeed();
    const topicDescriptions: Record<SignalTopic, string> = {
      idea: 'a brand idea you’re ready to shape',
      challenge: 'a marketing challenge that needs untangling',
      change: 'a new direction your brand is growing into',
    };
    const energyDescriptions: Record<SignalEnergy, string> = {
      quiet: 'a team finding its footing',
      spark: 'a team ready to move',
      unsure: 'a team pulled in many directions',
    };
    const nextSteps: Record<SignalNeed, { title: string; direction: string; prompt: string }> = {
      clarity: {
        title: 'Get clear on what matters.',
        direction: 'Name the most important thing your brand needs to make clear.',
        prompt: 'What does your audience most need to understand about your brand?',
      },
      connection: {
        title: 'Find the story your team can share.',
        direction: 'Start with what you want customers and teammates to understand.',
        prompt: 'What do you want people to feel and understand about your brand?',
      },
      momentum: {
        title: 'Turn clarity into a next move.',
        direction: 'Choose one focused action your team can take next.',
        prompt: 'What is one focused marketing move your team can make next?',
      },
    };

    return {
      title: nextSteps[need].title,
      direction: nextSteps[need].direction,
      reflection: `You’re carrying ${topicDescriptions[topic]}, with ${energyDescriptions[energy]}.`,
      prompt: `${nextSteps[need].prompt} We’re working through ${topicDescriptions[topic]}.`,
    };
  });

  protected readonly demoProjects: DemoProject[] = [
    {
      id: 'focus-finder',
      title: 'Brand Focus Finder',
      category: 'Positioning',
      description: 'A quick way to sort through brand priorities and find the focus that matters now.',
      tags: ['Brand positioning', 'Marketing priorities', 'Team alignment'],
      product: 'Explore clarity, connection and momentum as lenses for a brand challenge. The selected focus stays visible while you consider what matters most.',
      architecture: [
        'Start with the business goal and audience you need to reach.',
        'Name the few priorities competing for attention.',
        'Choose one focus that can align the team and guide the next move.',
      ],
      challenge: 'Marketing can quickly become a list of competing priorities. A simple filter offers a moment to choose the focus that matters most.',
      hiringAngle: 'A short strategy prompt for getting from a broad challenge to a clearer marketing focus.',
      clientAngle: 'Choose the focus that feels most relevant to your brand challenge.',
      featured: true,
    },
    {
      id: 'conversation-starter',
      title: 'Brand Conversation Starter',
      category: 'Messaging',
      description: 'Helpful prompts for making the first conversation about brand or growth a little easier.',
      tags: ['Brand messaging', 'Founder alignment', 'Team conversations'],
      product: 'Choose a prompt to get a useful conversation about brand positioning, messaging or the next marketing move started.',
      architecture: [
        'Start with what customers need to understand and feel.',
        'Find the words the team can use consistently.',
        'Turn the clearest thought into a conversation everyone can carry forward.',
      ],
      challenge: 'The most useful conversations often start with one clear question. Optional prompts help a founder or team find that starting point.',
      hiringAngle: 'A practical way to turn an open-ended brand challenge into a more focused conversation.',
      clientAngle: 'Pick a prompt and start shaping the conversation your brand needs.',
    },
    {
      id: 'accent-studio',
      title: 'Brand Feeling Studio',
      category: 'Brand expression',
      description: 'A tiny visual exercise in how color can shift the feeling of a brand.',
      tags: ['Brand expression', 'Tone and feeling', 'Visual direction'],
      product: 'Try ochre, clay or sage and notice how each accent changes the mood of the brand expression.',
      architecture: [
        'Decide what the brand should make people feel.',
        'Explore a small set of visual cues that express that feeling.',
        'Choose a direction the team can make consistent across touchpoints.',
      ],
      challenge: 'Brand expression is more than words. A small visual shift makes it easier to discuss what a brand should feel like.',
      hiringAngle: 'A lightweight exercise for exploring the feelings and cues a brand might express.',
      clientAngle: 'Try a few moods and discuss which one feels most like your brand.',
    },
  ];

  protected readonly visibleProjects = computed(() => {
    const filter = this.activeProjectFilter();
    const query = this.projectQuery().trim().toLowerCase();

    return this.demoProjects.filter((project) => {
      const matchesFilter = filter === 'All' || project.category === filter;
      const searchableText = `${project.title} ${project.description} ${project.category} ${project.tags.join(' ')}`;
      const matchesQuery = !query || searchableText.toLowerCase().includes(query);
      return matchesFilter && matchesQuery;
    });
  });

  private readonly conversationStarters = [
    'What do you want people to feel and understand about your brand?',
    'Where does your marketing feel less clear or connected than you would like?',
    'What is the most meaningful next step for your brand right now?',
  ];

  protected readonly focusThemes: FocusTheme[] = [
    {
      number: '01',
      title: 'Get clear on what makes you different',
      description: 'Find the positioning and priorities that give your brand a clear reason to matter.',
      category: 'Clarity',
      icon: '✳',
    },
    {
      number: '02',
      title: 'Craft messaging people can feel',
      description: 'Turn what makes your brand matter into human language your audience and team can connect with.',
      category: 'Connection',
      icon: '↗',
    },
    {
      number: '03',
      title: 'Turn strategy into meaningful growth',
      description: 'Bring teams together around focused action, learning and growth that lasts.',
      category: 'Momentum',
      icon: '⌁',
    },
  ];

  protected readonly visibleThemes = computed(() => {
    const filter = this.activeFilter();
    return filter === 'All'
      ? this.focusThemes
      : this.focusThemes.filter((theme) => theme.category === filter);
  });

  protected readonly contactForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    topic: new FormControl('Fractional CMO partnership', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12)],
    }),
  });

  ngAfterViewInit(): void {
    this.setupScrollCompanion();
    if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }

    const shell = this.host.nativeElement.querySelector<HTMLElement>('.portfolio-shell');
    const revealTargets = this.host.nativeElement.querySelectorAll<HTMLElement>('.reveal-on-scroll');
    if (!shell || revealTargets.length === 0) {
      return;
    }

    shell.classList.add('motion-ready');
    this.revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' },
    );

    revealTargets.forEach((target) => this.revealObserver?.observe(target));
    this.revealMutationObserver = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement)) {
            continue;
          }

          if (node.matches('.reveal-on-scroll')) {
            this.revealObserver?.observe(node);
          }
          node.querySelectorAll<HTMLElement>('.reveal-on-scroll').forEach((target) => {
            this.revealObserver?.observe(target);
          });
        }
      }
    });
    this.revealMutationObserver.observe(shell, { childList: true, subtree: true });
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
    this.revealMutationObserver?.disconnect();
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.handleCompanionScroll);
      window.removeEventListener('resize', this.handleCompanionScroll);
      if (this.scrollFrame !== undefined && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(this.scrollFrame);
      }
    }
    if (this.weatherTimer) {
      clearTimeout(this.weatherTimer);
    }
  }

  private setupScrollCompanion(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const climber = this.host.nativeElement.querySelector<HTMLElement>('.companion-climber');
    const supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll(root block)');
    const prefersReducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!climber || supportsScrollTimeline || prefersReducedMotion) {
      return;
    }

    this.companionClimber = climber;
    this.zone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.handleCompanionScroll, { passive: true });
      window.addEventListener('resize', this.handleCompanionScroll, { passive: true });
      this.updateCompanionPosition();
    });
  }

  private updateCompanionPosition(): void {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
    const travel = Math.max(0, window.innerHeight - 228);
    this.companionClimber?.style.setProperty('--climb-offset', `${progress * travel}px`);
  }

  @HostListener('document:keydown', ['$event'])
  protected handleGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.dialogPanel() !== null) {
      event.preventDefault();
      this.closePanel();
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.dialogPanel() === 'commands') {
        this.closePanel();
      } else {
        this.openCommandPalette();
      }
      return;
    }

    if (event.key === '/' && this.dialogPanel() === null) {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return;
      }

      event.preventDefault();
      this.projectSearchInput?.nativeElement.focus();
    }
  }

  protected toggleTheme(): void {
    this.lightMode.update((isLight) => !isLight);
  }

  protected chooseWeather(answer: 'sun' | 'snow'): void {
    if (this.weatherTimer) {
      clearTimeout(this.weatherTimer);
    }

    this.weatherStage.set(answer === 'sun' ? 'sunny' : 'snowing');
    this.weatherTimer = setTimeout(
      () => this.weatherStage.set(answer === 'sun' ? 'sunny-message' : 'snow-message'),
      answer === 'sun' ? 1500 : 3600,
    );
  }

  protected dismissWeatherIntro(): void {
    if (this.weatherTimer) {
      clearTimeout(this.weatherTimer);
    }
    this.weatherStage.set('dismissed');
  }

  protected setSignalTopic(topic: SignalTopic): void {
    this.signalTopic.set(topic);
    this.signalGenerated.set(false);
  }

  protected setSignalEnergy(energy: SignalEnergy): void {
    this.signalEnergy.set(energy);
    this.signalGenerated.set(false);
  }

  protected setSignalNeed(need: SignalNeed): void {
    this.signalNeed.set(need);
    this.signalGenerated.set(false);
  }

  protected readSignal(): void {
    this.signalGenerated.set(true);
  }

  protected takeSignalToContact(): void {
    this.contactForm.controls.message.setValue(this.signalResult().prompt);
    this.contactForm.controls.message.markAsDirty();
    this.formStatus.set('');
    this.starterStatus.set('Your brand conversation prompt has been added to the message.');
    this.goToSection('contact');
  }

  protected setFilter(filter: 'All' | FocusArea): void {
    this.activeFilter.set(filter);
  }

  protected setProjectFilter(filter: ProjectFilter): void {
    this.activeProjectFilter.set(filter);
  }

  protected setProjectQuery(event: Event): void {
    this.projectQuery.set((event.target as HTMLInputElement).value);
  }

  protected clearProjectSearch(): void {
    this.projectQuery.set('');
  }

  protected setCommandQuery(event: Event): void {
    this.commandQuery.set((event.target as HTMLInputElement).value);
  }

  protected setAudienceMode(mode: AudienceMode): void {
    this.audienceMode.set(mode);
  }

  protected setAccent(choice: AccentChoice): void {
    this.accentChoice.set(choice);
  }

  protected setProjectView(view: ProjectView): void {
    this.projectView.set(view);
  }

  protected openProject(project: DemoProject): void {
    this.selectedProject.set(project);
    this.projectView.set('product');
    this.openPanel('project');
  }

  protected openCommandPalette(): void {
    this.commandQuery.set('');
    this.openPanel('commands');
  }

  protected openBuildDetails(): void {
    this.openPanel('build');
  }

  protected closePanel(): void {
    const dialog = this.infoDialog?.nativeElement;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
        this.resetPanel();
      }
    } else {
      this.resetPanel();
    }
  }

  protected handlePanelClose(): void {
    this.resetPanel();
  }

  protected runCommand(commandId: CommandId): void {
    switch (commandId) {
      case 'work':
        this.goToSection('work');
        break;
      case 'signal':
        this.goToSection('signal');
        break;
      case 'sandbox':
        this.goToSection('sandbox');
        break;
      case 'contact':
        this.goToSection('contact');
        break;
      case 'build':
        this.openBuildDetails();
        break;
      case 'copy-link':
        this.closePanel();
        void this.copyProfileLink();
        break;
      case 'resume':
        break;
    }
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected useConversationStarter(): void {
    const nextIndex = (this.starterIndex() + 1) % this.conversationStarters.length;
    this.starterIndex.set(nextIndex);
    this.contactForm.controls.message.setValue(this.conversationStarters[nextIndex]);
    this.contactForm.controls.message.markAsDirty();
    this.formStatus.set('');
    this.starterStatus.set(`Starter ${nextIndex + 1} of ${this.conversationStarters.length} added to your message.`);
  }

  protected async copyProfileLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.linkedInUrl);
      this.copyStatus.set('LinkedIn profile link copied.');
    } catch (error) {
      console.error('Unable to copy the LinkedIn profile link.', error);
      this.copyStatus.set('Copy is unavailable here. Use the LinkedIn button instead.');
    }
  }

  protected async submitMessage(): Promise<void> {
    this.formStatus.set('');
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    const formData = this.contactForm.getRawValue();
    void this.email.send(formData.name, formData.email).catch((error: unknown) => {
      console.error('Unable to send the contact confirmation email.', error);
    });

    try {
      const response = await fetch('https://stately-muffin-bd0821.netlify.app/.netlify/functions/api/registeruser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`Contact form request failed with status ${response.status}.`);
      }

      this.formStatus.set(`Thanks, ${formData.name}! Your message has been sent.`);
      this.contactForm.reset();
    } catch (error) {
      console.error('Unable to submit the contact form.', error);
      this.formStatus.set('Sorry, your message could not be sent. Please try again or reach out on LinkedIn.');
    }
  }

  private openPanel(panel: Exclude<DialogPanel, null>): void {
    this.dialogPanel.set(panel);
    const dialog = this.infoDialog?.nativeElement;
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
  }

  private resetPanel(): void {
    this.dialogPanel.set(null);
    this.selectedProject.set(null);
    this.commandQuery.set('');
  }

  private goToSection(id: string): void {
    this.closePanel();
    this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
}
