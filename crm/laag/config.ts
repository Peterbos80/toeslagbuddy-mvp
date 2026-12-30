// Moet vóór Atomic CRM laden: zo weet het pakket dat dit een demo zonder server is.
(window as unknown as { _atomicCrmConfig: object })._atomicCrmConfig = { isDemo: true };
export {};
