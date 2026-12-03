import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { MyEmail } from './my-email';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should move the vine climber with scrolling when scroll timelines are unavailable', async () => {
    const scrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const scrollHeightDescriptor = Object.getOwnPropertyDescriptor(document.documentElement, 'scrollHeight');
    vi.stubGlobal('CSS', { supports: vi.fn().mockReturnValue(false) });

    const fixture = TestBed.createComponent(App);
    try {
      fixture.detectChanges();
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 300 });
      Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
      window.dispatchEvent(new Event('scroll'));
      if (typeof window.requestAnimationFrame === 'function') {
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      }

      const climber = fixture.nativeElement.querySelector('.companion-climber') as HTMLElement;
      const offset = Number.parseFloat(climber.style.getPropertyValue('--climb-offset'));
      expect(offset).toBeGreaterThan(0);
      expect(offset).toBeLessThan(window.innerHeight - 228);
    } finally {
      fixture.destroy();
      if (scrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', scrollYDescriptor);
      } else {
        Reflect.deleteProperty(window, 'scrollY');
      }
      if (scrollHeightDescriptor) {
        Object.defineProperty(document.documentElement, 'scrollHeight', scrollHeightDescriptor);
      } else {
        Reflect.deleteProperty(document.documentElement, 'scrollHeight');
      }
      vi.unstubAllGlobals();
    }
  });

  it('should render Sonia’s portfolio introduction', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('BRANDS');
    expect(compiled.querySelector('h1')?.textContent).toContain('GROW');
    expect(compiled.textContent).toContain('FRACTIONAL CMO');
    expect(compiled.querySelector('a[href="https://www.linkedin.com/in/soniaspecialist"]')).toBeTruthy();
  });

  it('should filter focus areas', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const connectionFilter = fixture.nativeElement.querySelectorAll('.filter-chip')[2] as HTMLButtonElement;
    connectionFilter.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.focus-card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.focus-card h3')?.textContent).toContain('Craft messaging people can feel');
  });

  it('should reveal focus cards reinserted after filtering', async () => {
    class ImmediateIntersectionObserver implements IntersectionObserver {
      readonly root: Element | Document | null = null;
      readonly rootMargin = '';
      readonly scrollMargin = '';
      readonly thresholds: ReadonlyArray<number> = [];

      constructor(private readonly callback: IntersectionObserverCallback) {}

      observe(target: Element): void {
        this.callback(
          [{ isIntersecting: true, target } as IntersectionObserverEntry],
          this,
        );
      }

      unobserve(): void {}
      disconnect(): void {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }

    vi.stubGlobal('IntersectionObserver', ImmediateIntersectionObserver);
    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();

      const filters = fixture.nativeElement.querySelectorAll('.filter-chip') as NodeListOf<HTMLButtonElement>;
      filters[2].click();
      fixture.detectChanges();
      filters[0].click();
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 0));

      const cards = fixture.nativeElement.querySelectorAll('.focus-card') as NodeListOf<HTMLElement>;
      expect(cards).toHaveLength(3);
      expect(Array.from(cards).every((card) => card.classList.contains('is-visible'))).toBe(true);
      fixture.destroy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('should send the sun to a corner before showing the warm response', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const yesButton = fixture.nativeElement.querySelector('.weather-choice-warm') as HTMLButtonElement;
    yesButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.weather-sun')?.classList.contains('is-moving')).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 1550));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.weather-sun')?.classList.contains('is-corner')).toBe(true);
    expect(fixture.nativeElement.querySelector('#weather-title')?.textContent).toContain('Now you may feel better');
    fixture.destroy();
  });

  it('should start full-screen snowfall for the no response', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const noButton = fixture.nativeElement.querySelectorAll('.weather-choice')[1] as HTMLButtonElement;
    noButton.click();
    fixture.detectChanges();

    const flakes = fixture.nativeElement.querySelectorAll('.weather-snowflake') as NodeListOf<HTMLElement>;
    expect(flakes).toHaveLength(72);
    expect(new Set(Array.from(flakes, (flake) => flake.style.width)).size).toBeGreaterThan(1);
    fixture.destroy();
  });

  it('should add a conversation starter to the message field', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const starterButton = fixture.nativeElement.querySelector('.starter-button') as HTMLButtonElement;
    starterButton.click();
    fixture.detectChanges();

    const message = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    expect(message.value).toContain('feel and understand about your brand');
  });

  it('should post valid contact form data to the registration API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const fixture = TestBed.createComponent(App);
    const emailService = TestBed.inject(MyEmail);
    vi.spyOn(emailService, 'send').mockResolvedValue(undefined);
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector('[formControlName="name"]') as HTMLInputElement;
    const email = fixture.nativeElement.querySelector('[formControlName="email"]') as HTMLInputElement;
    const message = fixture.nativeElement.querySelector('[formControlName="message"]') as HTMLTextAreaElement;
    name.value = 'Alex Example';
    email.value = 'alex@example.com';
    message.value = 'I would like to discuss my brand.';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    email.dispatchEvent(new Event('input', { bubbles: true }));
    message.dispatchEvent(new Event('input', { bubbles: true }));

    try {
      (fixture.nativeElement.querySelector('.contact-form') as HTMLFormElement)
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fetchMock).toHaveBeenCalledWith(
        'https://stately-muffin-bd0821.netlify.app/.netlify/functions/api/registeruser',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Alex Example',
            email: 'alex@example.com',
            topic: 'Fractional CMO partnership',
            message: 'I would like to discuss my brand.',
          }),
        },
      );
      expect(fixture.nativeElement.querySelector('.form-status')?.textContent)
        .toContain('Your message has been sent');
      expect(name.value).toBe('');
      expect(email.value).toBe('');
      expect(message.value).toBe('');
    } finally {
      fixture.destroy();
      vi.unstubAllGlobals();
    }
  });

  it('should show an error when the contact API rejects a submission', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const fixture = TestBed.createComponent(App);
    vi.spyOn(TestBed.inject(MyEmail), 'send').mockResolvedValue(undefined);
    fixture.detectChanges();
    const name = fixture.nativeElement.querySelector('[formControlName="name"]') as HTMLInputElement;
    const email = fixture.nativeElement.querySelector('[formControlName="email"]') as HTMLInputElement;
    const message = fixture.nativeElement.querySelector('[formControlName="message"]') as HTMLTextAreaElement;
    name.value = 'Alex Example';
    email.value = 'alex@example.com';
    message.value = 'I would like to discuss my brand.';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    email.dispatchEvent(new Event('input', { bubbles: true }));
    message.dispatchEvent(new Event('input', { bubbles: true }));

    try {
      (fixture.nativeElement.querySelector('.contact-form') as HTMLFormElement)
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.form-status')?.textContent)
        .toContain('your message could not be sent');
    } finally {
      fixture.destroy();
      vi.unstubAllGlobals();
    }
  });

  it('should compose a human signal from the selected check-ins', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const questions = fixture.nativeElement.querySelectorAll('.signal-question') as NodeListOf<HTMLElement>;
    (questions[0].querySelectorAll('button')[1] as HTMLButtonElement).click();
    (questions[1].querySelectorAll('button')[0] as HTMLButtonElement).click();
    (questions[2].querySelectorAll('button')[1] as HTMLButtonElement).click();
    (fixture.nativeElement.querySelector('.signal-submit') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.signal-result h3')?.textContent).toContain('Find the story');
    expect(fixture.nativeElement.querySelector('.signal-reflection')?.textContent).toContain('a marketing challenge that needs untangling');
    expect(fixture.nativeElement.querySelector('.signal-direction')?.textContent).toContain('Start with what you want customers and teammates to understand');
    expect(fixture.nativeElement.querySelector('.signal-contact-button')).toBeTruthy();

    fixture.destroy();
  });

  it('should search brand exercises by their focus tags', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const search = fixture.nativeElement.querySelector('.project-search input') as HTMLInputElement;
    search.value = 'brand messaging';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.bento-card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.bento-card h3')?.textContent).toContain('Brand Conversation Starter');
  });

  it('should open the command palette with Ctrl+K', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.portfolio-dialog')?.hasAttribute('open')).toBe(true);
    expect(fixture.nativeElement.querySelector('.command-search input')).toBeTruthy();
  });

  it('should close an open command palette with Escape', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.portfolio-dialog')?.hasAttribute('open')).toBe(false);
  });

  it('should update the live accent palette', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();

    const clayButton = fixture.nativeElement.querySelectorAll('.palette-option')[1] as HTMLButtonElement;
    clayButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.portfolio-shell')?.getAttribute('data-accent')).toBe('clay');
  });
});
