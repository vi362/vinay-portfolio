export interface EngineeringFundamental {
  id: string;
  title: string;
  stage: 'Implemented' | 'Studied' | 'Learning';
  summary: string;
  keyPoints: string[];
  codeSnippet?: string;
  codeLang?: string;
}

export const BACKEND_FUNDAMENTALS: EngineeringFundamental[] = [
  {
    id: 'rest-api',
    title: 'REST API Design',
    stage: 'Implemented',
    summary: 'Resource-oriented HTTP endpoints with predictable nouns, stateless semantics, and accurate status codes.',
    keyPoints: ['Proper HTTP verbs (GET, POST, PUT, PATCH, DELETE)', 'Consistent 2xx / 4xx / 5xx status semantics', 'Versioned paths and idempotent updates'],
    codeSnippet: `@GetMapping("/api/public/projects/{id}")\npublic ResponseEntity<ProjectDto> getById(@PathVariable String id) {\n  return ResponseEntity.ok(projectService.getPublishedById(id));\n}`,
    codeLang: 'java',
  },
  {
    id: 'spring-boot',
    title: 'Spring Boot Architecture',
    stage: 'Implemented',
    summary: 'Clean layered separation keeping controllers thin, business rules in services, and queries in repositories.',
    keyPoints: ['Controller -> Service -> Repository separation', 'DTO boundary isolation from JPA entities', 'Externalized environment configuration'],
  },
  {
    id: 'monolith',
    title: 'Monolithic Architecture',
    stage: 'Implemented',
    summary: 'Modular single-deployment applications offering simple local debugging, ACID transactions, and low operational overhead.',
    keyPoints: ['Strong compile-time module boundaries', 'Straightforward transactional integrity', 'Ideal starting point before premature splitting'],
  },
  {
    id: 'microservices',
    title: 'Microservices Architecture',
    stage: 'Learning',
    summary: 'Independently deployable domain services connected via HTTP APIs or asynchronous event streams.',
    keyPoints: ['Database-per-service ownership', 'Circuit breakers and retry budgets', 'Distributed tracing via correlation IDs'],
  },
  {
    id: 'jwt-auth',
    title: 'JWT Authentication',
    stage: 'Implemented',
    summary: 'Signed short-lived access tokens paired with revocable refresh tokens for stateless API authorization.',
    keyPoints: ['HMAC / RSA signature verification', 'Short access TTL with refresh rotation', 'Never embed secrets or passwords in claims'],
  },
  {
    id: 'spring-security',
    title: 'Spring Security',
    stage: 'Learning',
    summary: 'Filter-chain request authentication, role-based access control, CORS policy, and safe error handling.',
    keyPoints: ['Stateless SecurityFilterChain setup', 'BCrypt / Argon2id password encoding', '@PreAuthorize / route-level RBAC'],
  },
  {
    id: 'db-relations',
    title: 'Database Relationships',
    stage: 'Implemented',
    summary: 'Normalized relational modeling with explicit foreign keys, join tables, and deliberate cascade policies.',
    keyPoints: ['One-to-Many & Many-to-Many mapping', 'Composite PKs on join tables (project_skills)', 'Referential integrity enforced in MySQL'],
  },
  {
    id: 'jpa-hibernate',
    title: 'JPA & Hibernate',
    stage: 'Implemented',
    summary: 'Object-relational mapping with awareness of lazy fetching, N+1 query risks, and open-in-view disabled.',
    keyPoints: ['spring.jpa.open-in-view=false', 'Explicit fetch joins to avoid N+1', 'DTO projections for read-heavy views'],
  },
  {
    id: 'exception-handling',
    title: 'Exception Handling',
    stage: 'Implemented',
    summary: 'Centralized @RestControllerAdvice translating exceptions into structured, non-leaking error payloads.',
    keyPoints: ['No raw stack traces returned to clients', 'Consistent error code, message, timestamp', 'Distinguish validation vs domain vs 500 errors'],
  },
  {
    id: 'api-validation',
    title: 'API Validation',
    stage: 'Implemented',
    summary: 'Strict server-side DTO validation ensuring invalid or oversized inputs fail fast before reaching persistence.',
    keyPoints: ['Jakarta Bean Validation (@Valid, @NotBlank, @Email)', 'Boundary checks on strings, lists, and uploads', 'MIME type and file size enforcement'],
  },
  {
    id: 'pagination',
    title: 'Pagination & Sorting',
    stage: 'Implemented',
    summary: 'Bounded list queries protecting memory and database latency as table row counts grow.',
    keyPoints: ['Pageable / Page<T> responses', 'Allowlisted sort columns', 'Explicit page size maximums'],
  },
  {
    id: 'indexing',
    title: 'Database Indexing',
    stage: 'Studied',
    summary: 'Targeted B-Tree indexes on filter, join, and sort columns to prevent unnecessary full table scans.',
    keyPoints: ['Composite index leftmost-prefix rule', 'Verify plans with EXPLAIN ANALYZE', 'Balance read speed against write overhead'],
  },
  {
    id: 'redis-caching',
    title: 'Redis Caching',
    stage: 'Learning',
    summary: 'In-memory key-value caching for hot read paths, TTL expiration, and distributed rate limiting.',
    keyPoints: ['Cache-aside read pattern', 'Explicit TTLs & invalidation on write', 'Graceful fallback when Redis is unavailable'],
  },
  {
    id: 'kafka-messaging',
    title: 'Kafka Messaging',
    stage: 'Learning',
    summary: 'Decoupled event streaming for asynchronous workflows, audit pipelines, and spike buffering.',
    keyPoints: ['Topics, partitions, and consumer groups', 'At-least-once delivery & idempotent consumers', 'Dead-letter topics for poison messages'],
  },
  {
    id: 'service-comm',
    title: 'Microservices Communication',
    stage: 'Learning',
    summary: 'Choosing synchronous REST/gRPC versus asynchronous messaging based on latency and coupling needs.',
    keyPoints: ['Strict connect & read timeouts', 'Exponential backoff with jitter', 'Propagate request correlation IDs'],
  },
  {
    id: 'swagger',
    title: 'Swagger / OpenAPI',
    stage: 'Implemented',
    summary: 'Interactive API contracts documenting routes, schemas, status codes, and Bearer auth testing.',
    keyPoints: ['Springdoc OpenAPI UI at /swagger-ui.html', 'Security scheme for JWT verification', 'Clear request/response DTO examples'],
  },
];

export interface InvestigationStage {
  number: number;
  title: string;
  phase: 'Diagnosis' | 'Mitigation & Recovery';
  summary: string;
  checks: string[];
}

export const INCIDENT_STAGES: InvestigationStage[] = [
  {
    number: 1,
    title: 'Confirm the Incident',
    phase: 'Diagnosis',
    summary: 'Validate the alert against real traffic before making changes and establish severity and blast radius.',
    checks: ['Verify whether failure affects real users or a single synthetic probe', 'Identify impacted endpoints, HTTP methods, and error ratio', 'Classify severity and start an incident timeline log'],
  },
  {
    number: 2,
    title: 'Investigate Recent Changes',
    phase: 'Diagnosis',
    summary: 'Correlate the start timestamp with deployments, config flips, migrations, or secret rotations.',
    checks: ['Check last deployed build/commit and CI/CD pipeline logs', 'Review environment variable or feature-flag updates', 'Inspect recent Flyway/Liquibase schema migrations'],
  },
  {
    number: 3,
    title: 'Analyze Application Logs',
    phase: 'Diagnosis',
    summary: 'Isolate the earliest failing exception and follow request correlation IDs across layers.',
    checks: ['Filter structured logs by ERROR level and HTTP 5xx status', 'Capture first root stack trace rather than downstream noise', 'Trace request correlation IDs across upstream/downstream calls'],
  },
  {
    number: 4,
    title: 'Verify Infrastructure Health',
    phase: 'Diagnosis',
    summary: 'Rule out resource exhaustion, container restarts, OOMKills, or network packet drops.',
    checks: ['Inspect CPU utilization, load average, and throttling', 'Check JVM heap/GC pauses and container memory limits', 'Verify disk space, file descriptors, and DNS/network reachability'],
  },
  {
    number: 5,
    title: 'Investigate Database Health',
    phase: 'Diagnosis',
    summary: 'Check whether the API tier is stalled waiting on database connections, locks, or slow queries.',
    checks: ['Inspect HikariCP active/pending connection pool usage', 'Query slow query log and active lock/deadlock waits', 'Confirm primary connectivity and replica lag status'],
  },
  {
    number: 6,
    title: 'Check Redis and Caching',
    phase: 'Diagnosis',
    summary: 'Determine if cache misses, latency spikes, or eviction storms are amplifying load onto MySQL.',
    checks: ['Verify Redis ping availability and command latency', 'Check cache hit ratio drop or sudden eviction spikes', 'Inspect key TTLs and potential cache invalidation loops'],
  },
  {
    number: 7,
    title: 'Investigate External Dependencies',
    phase: 'Diagnosis',
    summary: 'Separate internal application bugs from third-party outages, timeouts, or certificate failures.',
    checks: ['Verify payment, email, OAuth, or cloud storage endpoints', 'Check connection/read timeout thresholds and thread blocking', 'Confirm circuit breaker state (open/half-open/closed)'],
  },
  {
    number: 8,
    title: 'Analyze Traffic Patterns',
    phase: 'Diagnosis',
    summary: 'Detect unexpected surges, retry storms, or abusive bot patterns saturating backend capacity.',
    checks: ['Compare current RPS against baseline for the same hour', 'Check for tight client retry loops amplifying 5xx traffic', 'Verify rate limiting rules and edge WAF logs'],
  },
  {
    number: 9,
    title: 'Determine the Blast Radius',
    phase: 'Diagnosis',
    summary: 'Map affected users, regions, and dependent services so recovery actions protect healthy flows.',
    checks: ['List dependent services degraded by this component', 'Quantify impacted user workflows (auth, checkout, read-only)', 'Communicate clear status updates to stakeholders'],
  },
  {
    number: 10,
    title: 'Choose the Recovery Strategy',
    phase: 'Mitigation & Recovery',
    summary: 'Prioritize fast, safe restoration of user traffic before deep debugging or permanent refactors.',
    checks: ['Roll back the offending deployment if change-correlated', 'Apply targeted mitigation (feature toggle, scaling, cache bypass)', 'Verify recovery via error-rate, latency, and smoke checks'],
  },
];

export interface FailureScenario {
  id: string;
  title: string;
  problem: string;
  symptoms: string[];
  investigationSteps: string[];
  possibleCauses: string[];
  immediateMitigation: string[];
  longTermPrevention: string[];
}

export const FAILURE_SCENARIOS: FailureScenario[] = [
  {
    id: 'deploy-500',
    title: 'Scenario 1: Deployment Causes HTTP 500 Errors',
    problem: 'Immediately after releasing a new Spring Boot build, public and authenticated endpoints start returning HTTP 500 responses.',
    symptoms: ['Sharp spike in 5xx rate aligning with release timestamp', 'Health checks failing on newly started instances', 'Elevated NullPointerException or schema mismatch errors in logs'],
    investigationSteps: ['Compare failure start time with CI/CD deploy completion', 'Inspect container startup and first failing request stack traces', 'Verify environment variables and pending/applied Flyway migrations'],
    possibleCauses: ['Missing or mistyped environment variable', 'Incompatible database column rename or null constraint', 'Unhandled deserialization or dependency version mismatch'],
    immediateMitigation: ['Roll back application artifact to the last known healthy build', 'Keep backward-compatible schema columns intact during rollback', 'Confirm 5xx rate returns to baseline across all pods'],
    longTermPrevention: ['Enforce expand-and-contract database migrations', 'Validate required env config at startup using @ConfigurationProperties', 'Gate production deploys with staged canary smoke tests'],
  },
  {
    id: 'slow-healthy',
    title: 'Scenario 2: Application Slowdown Despite Healthy Servers',
    problem: 'CPU and memory metrics remain well below saturation, yet p95 and p99 API response latency climbs from milliseconds into seconds.',
    symptoms: ['Healthy CPU/memory graphs paired with high response latency', 'Increasing request timeouts and queue buildup', 'Request threads parked in WAITING or TIMED_WAITING state'],
    investigationSteps: ['Check thread dumps for blocked DB or HTTP client threads', 'Inspect HikariCP pending connections and slow query logs', 'Measure external API latency and missing query indexes'],
    possibleCauses: ['Missing SQL index causing full table scans under load', 'Connection pool exhaustion from long transactions', 'Synchronous third-party calls lacking strict read timeouts'],
    immediateMitigation: ['Kill runaway blocking queries or isolate slow endpoint traffic', 'Enforce realistic timeouts and circuit breakers on external calls', 'Add emergency index online if safely validated'],
    longTermPrevention: ['Add query-plan checks to PR reviews for new repository queries', 'Keep @Transactional scopes short and exclude HTTP calls inside them', 'Track pool wait time and dependency p99 latency with Micrometer'],
  },
  {
    id: 'cpu-100',
    title: 'Scenario 3: CPU Utilization Reaches 100%',
    problem: 'Application containers peg CPU cores at 100%, starving request scheduling, GC threads, and readiness probes.',
    symptoms: ['Sustained 100% CPU across pods with elevated load average', 'Frequent Kubernetes/load-balancer readiness failures', 'Delayed GC safepoints and slow JSON/regex operations'],
    investigationSteps: ['Capture thread dump and correlate top CPU OS threads', 'Check recent algorithmic, regex, or loop changes', 'Inspect traffic spikes or retry amplification in access logs'],
    possibleCauses: ['Catastrophic regex backtracking or unintended infinite loop', 'O(n^2) in-memory processing on unbounded list results', 'Excessive thread contention or tight retry storm'],
    immediateMitigation: ['Rate-limit abusive or retry-storm traffic at the edge', 'Roll back offending release or temporarily scale horizontally', 'Restart wedged instances after capturing diagnostic dumps'],
    longTermPrevention: ['Enforce bounded pagination on every collection endpoint', 'Add CPU throttling alerts and continuous profiling readiness', 'Load-test CPU-intensive serialization and batch jobs'],
  },
  {
    id: 'db-outage',
    title: 'Scenario 4: Database Outage',
    problem: 'Primary relational database becomes unreachable or stops accepting new connections, halting write operations across dependent APIs.',
    symptoms: ['SQLTransientConnectionException and connection refused logs', 'All mutating endpoints failing immediately with 5xx', 'Replica lag rising or primary health check failing'],
    investigationSteps: ['Confirm DB instance availability, storage space, and network SG rules', 'Check max_connections exhaustion vs actual server failure', 'Verify automated failover status and replica promotion health'],
    possibleCauses: ['Disk full on database volume halting writes', 'Exhausted max_connections from unscaled pod replica count', 'Network partition or unintended credential rotation'],
    immediateMitigation: ['Free/expand storage or rotate mismatched secret values immediately', 'Shed non-critical write load and restore read-only fallback where safe', 'Trigger managed failover or point-in-time recovery if corrupted'],
    longTermPrevention: ['Monitor disk free space and connection headroom with early alerts', 'Configure automated encrypted backups and practice restore drills', 'Use connection pooling limits aligned with DB max_connections'],
  },
  {
    id: 'redis-overload',
    title: 'Scenario 5: Redis Failure and Database Overload',
    problem: 'When Redis goes unavailable or evicts hot keys simultaneously, traffic bypasses the cache and overwhelms MySQL (cache stampede).',
    symptoms: ['Sudden 0% cache hit ratio and Redis timeout exceptions', 'Immediate spike in MySQL CPU, active connections, and read latency', 'Slow degradation spreading to unrelated API endpoints'],
    investigationSteps: ['Inspect Redis memory usage, eviction policy, and network reachability', 'Verify whether hot keys share identical expiration timestamps', 'Check if application lacks timeout/circuit-breaker fallback'],
    possibleCauses: ['Redis OOM eviction or node restart clearing hot cache entries', 'Synchronized TTL expiration causing simultaneous rebuild queries', 'Missing fail-fast timeouts on Redis client calls'],
    immediateMitigation: ['Enable request coalescing or shed non-essential read traffic', 'Restore Redis memory headroom and warm critical keys gradually', 'Tighten Redis command timeouts to stop thread pool stalling'],
    longTermPrevention: ['Add random jitter to cache TTLs to prevent synchronized expiry', 'Use short timeouts with local fallback or stale-while-revalidate', 'Load-test degraded behavior with caching intentionally disabled'],
  },
];

export const ILLUSTRATIVE_RCA = {
  title: 'Incident: HTTP 500 Errors Following an Application Deployment',
  severity: 'SEV-2 (Illustrative Sample Report)',
  summary:
    'Fictional engineering walkthrough demonstrating structured Root Cause Analysis documentation. Not an actual personal production incident.',
  timeline: [
    { time: '14:02 IST', event: 'Release v2.4.0 rolled out to production API service (illustrative).' },
    { time: '14:05 IST', event: 'Synthetic alert triggers as /api/v1/orders 5xx error ratio crosses 18% (sample metric).' },
    { time: '14:08 IST', event: 'On-call engineer confirms real user impact and links spike to release v2.4.0.' },
    { time: '14:11 IST', event: 'Application logs reveal MissingPropertyException for renamed env key BILLING_TIMEOUT_MS.' },
    { time: '14:15 IST', event: 'Rollback to v2.3.9 initiated across running containers.' },
    { time: '14:19 IST', event: 'Error ratio drops back to nominal baseline; verification checks pass.' },
  ],
  rootCause:
    'A configuration property was renamed in application code without updating the production deployment manifest or validating required bindings on startup.',
  impact:
    'Order creation requests failed for approximately 14 minutes during the illustrative incident window; read-only catalog endpoints remained unaffected.',
  immediateResolution:
    'Rolled back the application container image to v2.3.9, restoring expected request handling immediately without altering database state.',
  contributingFactors: [
    'Lazy property lookup failed only when the endpoint was invoked rather than at container startup.',
    'Staging environment still carried both old and new environment variable names, masking the mismatch.',
  ],
  preventiveActions: [
    'Adopt typed @ConfigurationProperties with @Validated so missing properties fail fast at startup.',
    'Add automated config diff checks between staging and production manifests in CI.',
    'Maintain smoke tests covering critical authenticated write endpoints immediately post-deploy.',
  ],
  monitoringImprovements: [
    'Alert on container readiness flap and first-occurrence exception signature spikes after deploys.',
    'Annotate latency and error-rate Grafana dashboards with deployment markers automatically.',
  ],
};

export interface SecurityPractice {
  id: string;
  title: string;
  summary: string;
  details: string[];
  codeSnippet?: string;
}

export const SECURITY_PRACTICES: SecurityPractice[] = [
  {
    id: 'validation',
    title: 'Server-Side Validation',
    summary: 'Never trust client input. Validate shape, lengths, formats, and numeric boundaries inside backend DTOs.',
    details: ['Jakarta Bean Validation (@Valid, @NotBlank, @Email, @Size)', 'Reject unknown or oversized payloads before service logic', 'Return uniform field-level validation error structures'],
    codeSnippet: `public record LoginRequest(\n  @NotBlank @Email String email,\n  @NotBlank @Size(min = 8, max = 128) String password\n) {}`,
  },
  {
    id: 'rate-limiting',
    title: 'API Rate Limiting',
    summary: 'Throttle authentication, OTP, and expensive endpoints using Bucket4j or Redis-backed token buckets.',
    details: ['Per-IP and per-account rate limits on /api/auth/login', 'OTP request cooldown windows to stop abuse', 'Return HTTP 429 Too Many Requests with Retry-After header'],
  },
  {
    id: 'hashing',
    title: 'Secure Password Hashing',
    summary: 'Store salted one-way cryptographic hashes using Argon2id, BCrypt, or scrypt — never plaintext or MD5/SHA1.',
    details: ['Unique CSPRNG salt per user credential', 'Constant-time comparison to avoid timing attacks', 'Tunable work factors for evolving hardware'],
  },
  {
    id: 'auth-errors',
    title: 'Safe Authentication Errors',
    summary: 'Return generic error responses on failed sign-in attempts to prevent account enumeration.',
    details: ['Use "Invalid email or password" for both unknown users and bad passwords', 'Avoid exposing stack traces, SQL errors, or internal class names', 'Log granular failure context strictly on the server'],
  },
  {
    id: 'secure-auth',
    title: 'Secure Authentication & RBAC',
    summary: 'Combine Spring Security filter chains with JWT, OAuth 2.0 / OIDC where appropriate, and least-privilege roles.',
    details: ['Verify signature, issuer, expiry, and token type server-side', 'Separate public read-only routes from ADMIN mutations', 'Short-lived access tokens + revocable refresh tokens'],
  },
  {
    id: 'sql-injection',
    title: 'SQL Injection Prevention',
    summary: 'Use parameterized queries, prepared statements, and JPA repositories exclusively.',
    details: ['Never concatenate raw user strings into SQL or JPQL', 'Allowlist dynamic sort/filter column names', 'Run DB accounts with minimal required table privileges'],
  },
  {
    id: 'headers-transport',
    title: 'CORS, CSRF, HTTPS & Headers',
    summary: 'Harden transport and browser boundaries with explicit origin allowlists and modern security headers.',
    details: ['Enforce HTTPS/TLS everywhere with HSTS in production', 'Restrict CORS to exact trusted production origins', 'Set X-Content-Type-Options, CSP, and Referrer-Policy'],
  },
  {
    id: 'secrets-deps',
    title: 'Secrets, Uploads & Supply Chain',
    summary: 'Keep credentials in environment managers, validate file uploads strictly, and scan dependencies regularly.',
    details: ['Zero hardcoded DB passwords, JWT secrets, or Cloudinary keys in Git', 'Validate upload MIME types, extensions, and size ceilings', 'Automate dependency checks (OWASP Dependency-Check / Dependabot)'],
  },
];

// Illustrative Observability Sample Series (STRICTLY LABELED AS SAMPLE DATA IN UI)
export const OBSERVABILITY_SAMPLES: Record<
  '1h' | '6h' | '24h',
  {
    summary: {
      requestsPerMin: string;
      errorRate: string;
      p95Latency: string;
      cpuPct: string;
      memoryPct: string;
      diskPct: string;
      networkMbps: string;
      dbPoolPct: string;
      queryMs: string;
      replicaLagMs: string;
      cacheHitPct: string;
      redisLatencyMs: string;
      ordersPerMin: string;
      paymentsSuccessPct: string;
      loginsPerMin: string;
    };
    latencySeries: Array<{ label: string; p50: number; p95: number; rps: number; errors: number }>;
    resourceSeries: Array<{ label: string; cpu: number; memory: number; dbPool: number; cacheHit: number }>;
  }
> = {
  '1h': {
    summary: {
      requestsPerMin: '1,240',
      errorRate: '0.18%',
      p95Latency: '84 ms',
      cpuPct: '41%',
      memoryPct: '62%',
      diskPct: '48%',
      networkMbps: '112 Mbps',
      dbPoolPct: '34%',
      queryMs: '11.4 ms',
      replicaLagMs: '18 ms',
      cacheHitPct: '94.2%',
      redisLatencyMs: '1.2 ms',
      ordersPerMin: '38',
      paymentsSuccessPct: '99.4%',
      loginsPerMin: '64',
    },
    latencySeries: [
      { label: '10m', p50: 28, p95: 76, rps: 1180, errors: 2 },
      { label: '20m', p50: 31, p95: 82, rps: 1210, errors: 1 },
      { label: '30m', p50: 35, p95: 94, rps: 1320, errors: 3 },
      { label: '40m', p50: 29, p95: 80, rps: 1255, errors: 2 },
      { label: '50m', p50: 30, p95: 84, rps: 1240, errors: 2 },
      { label: '60m', p50: 27, p95: 78, rps: 1195, errors: 1 },
    ],
    resourceSeries: [
      { label: '10m', cpu: 38, memory: 60, dbPool: 30, cacheHit: 94 },
      { label: '20m', cpu: 41, memory: 61, dbPool: 32, cacheHit: 95 },
      { label: '30m', cpu: 48, memory: 63, dbPool: 41, cacheHit: 93 },
      { label: '40m', cpu: 43, memory: 62, dbPool: 36, cacheHit: 94 },
      { label: '50m', cpu: 41, memory: 62, dbPool: 34, cacheHit: 94 },
      { label: '60m', cpu: 39, memory: 61, dbPool: 31, cacheHit: 95 },
    ],
  },
  '6h': {
    summary: {
      requestsPerMin: '1,480',
      errorRate: '0.24%',
      p95Latency: '96 ms',
      cpuPct: '47%',
      memoryPct: '65%',
      diskPct: '49%',
      networkMbps: '138 Mbps',
      dbPoolPct: '42%',
      queryMs: '14.1 ms',
      replicaLagMs: '24 ms',
      cacheHitPct: '92.8%',
      redisLatencyMs: '1.5 ms',
      ordersPerMin: '46',
      paymentsSuccessPct: '99.1%',
      loginsPerMin: '79',
    },
    latencySeries: [
      { label: '08:00', p50: 26, p95: 72, rps: 980, errors: 1 },
      { label: '09:00', p50: 34, p95: 89, rps: 1310, errors: 3 },
      { label: '10:00', p50: 42, p95: 118, rps: 1790, errors: 6 },
      { label: '11:00', p50: 38, p95: 102, rps: 1620, errors: 4 },
      { label: '12:00', p50: 35, p95: 94, rps: 1510, errors: 3 },
      { label: '13:00', p50: 32, p95: 88, rps: 1480, errors: 2 },
    ],
    resourceSeries: [
      { label: '08:00', cpu: 31, memory: 58, dbPool: 25, cacheHit: 95 },
      { label: '09:00', cpu: 44, memory: 61, dbPool: 39, cacheHit: 93 },
      { label: '10:00', cpu: 59, memory: 68, dbPool: 56, cacheHit: 91 },
      { label: '11:00', cpu: 52, memory: 66, dbPool: 46, cacheHit: 92 },
      { label: '12:00', cpu: 48, memory: 65, dbPool: 42, cacheHit: 93 },
      { label: '13:00', cpu: 47, memory: 65, dbPool: 40, cacheHit: 93 },
    ],
  },
  '24h': {
    summary: {
      requestsPerMin: '1,090',
      errorRate: '0.15%',
      p95Latency: '88 ms',
      cpuPct: '36%',
      memoryPct: '60%',
      diskPct: '47%',
      networkMbps: '98 Mbps',
      dbPoolPct: '29%',
      queryMs: '12.0 ms',
      replicaLagMs: '16 ms',
      cacheHitPct: '95.1%',
      redisLatencyMs: '1.1 ms',
      ordersPerMin: '31',
      paymentsSuccessPct: '99.5%',
      loginsPerMin: '52',
    },
    latencySeries: [
      { label: '00:00', p50: 21, p95: 58, rps: 420, errors: 0 },
      { label: '04:00', p50: 19, p95: 54, rps: 310, errors: 0 },
      { label: '08:00', p50: 29, p95: 80, rps: 1020, errors: 2 },
      { label: '12:00', p50: 41, p95: 112, rps: 1680, errors: 5 },
      { label: '16:00', p50: 36, p95: 95, rps: 1490, errors: 3 },
      { label: '20:00', p50: 28, p95: 76, rps: 1120, errors: 1 },
    ],
    resourceSeries: [
      { label: '00:00', cpu: 18, memory: 54, dbPool: 16, cacheHit: 97 },
      { label: '04:00', cpu: 15, memory: 53, dbPool: 12, cacheHit: 97 },
      { label: '08:00', cpu: 36, memory: 59, dbPool: 31, cacheHit: 95 },
      { label: '12:00', cpu: 55, memory: 66, dbPool: 51, cacheHit: 92 },
      { label: '16:00', cpu: 44, memory: 63, dbPool: 38, cacheHit: 94 },
      { label: '20:00', cpu: 32, memory: 58, dbPool: 27, cacheHit: 96 },
    ],
  },
};

export const OBSERVABILITY_TOOLS = [
  { name: 'Prometheus', role: 'Time-series metrics scraping and PromQL alert rules for service and JVM telemetry.' },
  { name: 'Grafana', role: 'Dashboards unifying application latency, database pools, cache hit rates, and deploy markers.' },
  { name: 'Spring Boot Actuator', role: 'Built-in /health, /info, and readiness/liveness probes for orchestration.' },
  { name: 'Micrometer', role: 'Vendor-neutral instrumentation facade exporting Spring Boot metrics to Prometheus or CloudWatch.' },
  { name: 'OpenTelemetry', role: 'Standardized distributed tracing and context propagation across microservice hops.' },
  { name: 'ELK Stack', role: 'Centralized Elasticsearch, Logstash, and Kibana pipeline for searchable structured JSON logs.' },
  { name: 'AWS CloudWatch', role: 'Managed cloud metrics, log groups, and alarm notifications for AWS-hosted workloads.' },
];

export const SECURITY_AUDIT_ITEMS = [
  { id: 'input-validation', label: 'Server-side input validation', detail: 'DTO annotations and boundary checks enforced on every mutating endpoint.' },
  { id: 'auth-rbac', label: 'Authentication and authorization', detail: 'Private endpoints verify valid tokens and least-privilege roles server-side.' },
  { id: 'password-hashing', label: 'Secure password hashing', detail: 'Credentials hashed using Argon2id, BCrypt, or scrypt with unique per-user salts.' },
  { id: 'rate-limiting', label: 'Login and OTP rate limiting', detail: 'Throttling active on auth and verification routes with HTTP 429 responses.' },
  { id: 'safe-responses', label: 'Secure API responses', detail: 'Generic auth errors, DTO projections, and zero leaked stack traces.' },
  { id: 'sql-injection', label: 'SQL injection prevention', detail: 'Prepared statements and JPA parameters used across all queries.' },
  { id: 'secrets-mgmt', label: 'Secrets management', detail: 'No database passwords, JWT signing keys, or API secrets committed to Git.' },
  { id: 'db-access', label: 'Database access security', detail: 'Network-isolated DB with least-privilege user credentials and regular backups.' },
  { id: 'https-enforce', label: 'HTTPS enforcement', detail: 'TLS enforced across public traffic with secure CORS and HTTP headers.' },
  { id: 'dep-scanning', label: 'Dependency vulnerability scanning', detail: 'Automated checks auditing Maven/npm dependencies for known CVEs.' },
];
