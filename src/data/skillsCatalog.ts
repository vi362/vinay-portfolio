import type { SkillCategory, SkillItem } from '../types/portfolio.ts';

interface SkillCategorySeed {
  category: SkillCategory;
  iconKey: string;
  skills: string[];
}

export const SKILL_CATEGORIES_CATALOG: SkillCategorySeed[] = [
  {
    category: 'Languages',
    iconKey: 'code',
    skills: ['Java', 'Python', 'SQL'],
  },
  {
    category: 'Fundamentals',
    iconKey: 'cpu',
    skills: [
      'Object-Oriented Programming',
      'Data Structures & Algorithms',
      'Operating Systems',
      'Computer Networks',
      'DBMS',
      'SOLID Principles',
    ],
  },
  {
    category: 'Java & Spring Core',
    iconKey: 'layers',
    skills: [
      'Core Java',
      'Spring Core',
      'Spring Boot',
      'Spring Annotations',
      'Dependency Injection',
      'Spring Bean Lifecycle',
      'Spring AOP',
      'Spring Boot Auto Configuration',
      'Spring MVC',
      'Spring Validation',
      'Spring Data JPA',
      'Spring Security',
    ],
  },
  {
    category: 'Backend Development',
    iconKey: 'server',
    skills: [
      'REST APIs',
      'RESTful Web Services',
      'JDBC',
      'JPA',
      'Hibernate',
      'JPQL',
      'Microservices',
      'Monolithic Architecture',
      'API Versioning',
      'Request Validation',
    ],
  },
  {
    category: 'Spring AI & Generative AI',
    iconKey: 'zap',
    skills: [
      'Spring AI',
      'Generative AI',
      'Large Language Models (LLMs)',
      'OpenAI API',
      'ChatClient API',
      'Prompt Engineering',
      'Retrieval-Augmented Generation (RAG)',
      'LLM Integration',
      'Embeddings',
      'Vector Databases',
      'Semantic Search',
      'AI Function Calling',
      'Structured AI Output',
      'AI Agents',
    ],
  },
  {
    category: 'AI & Machine Learning',
    iconKey: 'compass',
    skills: [
      'Machine Learning',
      'Supervised Learning',
      'Unsupervised Learning',
      'Regression',
      'Classification',
      'Clustering',
      'Feature Engineering',
      'Model Evaluation',
      'Hyperparameter Tuning',
      'Predictive Modeling',
      'Scikit-learn',
      'NumPy',
      'Pandas',
    ],
  },
  {
    category: 'Deep Learning & Computer Vision',
    iconKey: 'activity',
    skills: [
      'Deep Learning',
      'Artificial Neural Networks (ANN)',
      'Convolutional Neural Networks (CNN)',
      'TensorFlow',
      'Keras',
      'Computer Vision',
      'Natural Language Processing (NLP)',
      'Transfer Learning',
      'PyTorch',
      'OpenCV',
      'Model Training & Evaluation',
      'Matplotlib',
    ],
  },
  {
    category: 'Persistence & Databases',
    iconKey: 'database',
    skills: [
      'MySQL',
      'PostgreSQL',
      'MongoDB',
      'Redis',
      'Database Normalization',
      'Database Indexing',
      'Query Optimization',
      'ACID Properties',
      'Database Transactions',
      'Connection Pooling',
      'Criteria API',
    ],
  },
  {
    category: 'API Development & Documentation',
    iconKey: 'globe',
    skills: [
      'REST API Design',
      'Swagger / OpenAPI',
      'Postman',
      'JSON',
      'HTTP & HTTPS',
      'API Documentation',
      'API Integration',
    ],
  },
  {
    category: 'Security',
    iconKey: 'shield',
    skills: [
      'Spring Security',
      'JWT Authentication',
      'OAuth 2.0',
      'Role-Based Access Control (RBAC)',
      'Password Hashing',
      'API Security',
      'OWASP Top 10',
      'Secure Coding Practices',
    ],
  },
  {
    category: 'Messaging',
    iconKey: 'workflow',
    skills: [
      'Apache Kafka',
      'RabbitMQ',
      'Event-Driven Architecture',
      'Asynchronous Processing',
    ],
  },
  {
    category: 'Testing',
    iconKey: 'target',
    skills: [
      'JUnit 5',
      'Mockito',
      'Unit Testing',
      'Integration Testing',
      'Test-Driven Development',
      'Testcontainers',
    ],
  },
  {
    category: 'Architecture & System Design',
    iconKey: 'network',
    skills: [
      'System Design',
      'Low-Level Design (LLD)',
      'High-Level Design (HLD)',
      'Layered Architecture',
      'Clean Architecture',
      'Distributed Systems',
      'Scalability & Reliability',
      'Microservices Architecture',
    ],
  },
  {
    category: 'Cloud & DevOps',
    iconKey: 'cloud',
    skills: [
      'AWS',
      'AWS EC2',
      'AWS S3',
      'Docker',
      'Docker Compose',
      'Kubernetes',
      'Jenkins',
      'GitHub Actions',
      'CI/CD',
      'Linux',
      'Nginx',
      'Containerization',
    ],
  },
  {
    category: 'Tools',
    iconKey: 'terminal',
    skills: [
      'Git',
      'GitHub',
      'Eclipse',
      'IntelliJ IDEA',
      'Postman',
      'Maven',
      'Git Bash',
      'Linux CLI',
      'pgAdmin',
      'Redis CLI',
      'SonarQube',
      'JMeter',
    ],
  },
];

export const SKILL_CATEGORY_NAMES: SkillCategory[] = [
  ...SKILL_CATEGORIES_CATALOG.map((g) => g.category),
  'Other Technical Skills',
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildSkillsSeed(timestamp: string): SkillItem[] {
  const items: SkillItem[] = [];
  let order = 1;
  for (const group of SKILL_CATEGORIES_CATALOG) {
    const catSlug = slugify(group.category);
    for (const skillName of group.skills) {
      items.push({
        id: `sk-${catSlug}-${slugify(skillName)}`,
        name: skillName,
        category: group.category,
        iconKey: group.iconKey,
        description: '',
        stage: 'Implemented',
        featured: false,
        displayOrder: order,
        published: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      order += 1;
    }
  }
  return items;
}
