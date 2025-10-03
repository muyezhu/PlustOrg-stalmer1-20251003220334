# Stalmer1 DSL Specification

This document provides the complete specification for the Stalmer1 Domain-Specific Language (DSL). The DSL is a high-level, declarative language designed to enable rapid development of full-stack web applications by abstracting away boilerplate code.

## 1. Core Principles

- **Declarative**: You define *what* your application should do, not *how* it should do it.
- **Human-Readable**: The syntax is clean, minimal, and maps directly to business concepts.
- **Opinionated**: The DSL makes choices for you (e.g., tech stack, architecture) to ensure consistency and quality, while providing escape hatches for customization.

## 2. Syntax and Structure

The DSL uses a YAML-like syntax with significant whitespace. The top-level file (e.g., `schema.dsl`) can contain `entity`, `page`, `workflow`, and `config` blocks.

---

## 3. `entity` Blocks: Defining Data Models

Entities are the core of the application's data model. They translate directly to database tables and ORM models (Prisma).

### 3.1. Basic Definition

```dsl
entity User {
  id: UUID primaryKey
  firstName: String
  lastName: String
  email: String unique
  password: Password
  createdAt: DateTime readonly
  updatedAt: DateTime readonly
}
```

### 3.2. Data Types

| Type       | Description                                       | Generated Type (Prisma/TS) |
|------------|---------------------------------------------------|----------------------------|
| `String`   | Variable-length text                              | `String`                   |
| `Text`     | Long-form text                                    | `String` (`@db.Text`)      |
| `Int`      | Integer numbers                                   | `Int`                      |
| `Float`    | Floating-point numbers                            | `Float`                    |
| `Decimal`  | Fixed-point numbers for financial calculations    | `Decimal`                  |
| `Boolean`  | True or false values                              | `Boolean`                  |
| `DateTime` | Timestamp with date and time                      | `DateTime`                 |
| `Date`     | Date only                                         | `DateTime` (`@db.Date`)    |
| `UUID`     | Universally unique identifier                     | `String` (`@db.Uuid`)      |
| `JSON`     | JSON object                                       | `Json`                     |
| `Enum`     | A list of predefined string values (see below)    | Custom `enum` type         |
| `Password` | A secure field for storing passwords.             | `String`                   |

### 3.3. Field Constraints & Attributes

| Attribute       | Description                                                              | Example                        |
|-----------------|--------------------------------------------------------------------------|--------------------------------|
| `primaryKey`    | Marks the field as the primary key. Defaults to `id: UUID`.              | `id: UUID primaryKey`          |
| `unique`        | Ensures the value is unique across all records.                          | `email: String unique`         |
| `optional`      | The field can be null. All fields are required by default.               | `middleName: String optional`  |
| `default(...)`  | Sets a default value.                                                    | `retries: Int default(0)`      |
| `readonly`      | The field cannot be updated via generated forms/APIs.                    | `createdAt: DateTime readonly` |
| `@virtual(from: "...")` | Marks the field as a calculated field resolved by custom code.     | `fullName: String @virtual(from: "user.resolvers.ts#getFullName")` |

### 3.4. Virtual Fields

Virtual fields are calculated/computed fields that are not stored in the database but are resolved at runtime using custom TypeScript functions. This provides a type-safe "escape hatch" for complex, application-level logic.

#### Example

```dsl
entity User {
  firstName: String
  lastName: String
  fullName: String @virtual(from: "user.resolvers.ts#getFullName")
  birthDate: Date
  age: Int @virtual(from: "user.resolvers.ts#calculateAge")
}
```

The `@virtual` attribute takes a `from` parameter with the format: `"filename#functionName"`. If the function name is omitted, a default name is generated based on the field name (e.g., `getFullName` for a field named `fullName`).

#### Generated Resolver File

When the generator encounters virtual fields, it creates a resolver file (e.g., `src/server/user/user.resolvers.ts`) with placeholder functions:

```typescript
// This file is safe from being overwritten
// Add your resolver functions here

import { User } from '@prisma/client';

/**
 * Resolver for virtual field 'fullName'
 * @param user - The User entity
 * @returns The computed value for fullName
 */
export function getFullName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

/**
 * Resolver for virtual field 'age'
 * @param user - The User entity
 * @returns The computed value for age
 */
export function calculateAge(user: User): number {
  // TODO: Implement your logic here
  throw new Error('Resolver not implemented for field age');
}
```

#### Key Features

1. **Type Safety**: Resolver functions are strongly typed with entity types from Prisma.
2. **No Database Storage**: Virtual fields are excluded from the Prisma schema and database.
3. **Automatic Resolution**: The generated service automatically calls resolver functions when returning data.
4. **Safe from Overwrites**: Resolver files are never overwritten once created, preserving your custom logic.
5. **API Integration**: Virtual fields are included in API responses alongside regular fields.

### 3.5. Relationships

Relationships define how entities connect to each other.

#### One-to-Many (1:N)

```dsl
entity Post {
  id: UUID primaryKey
  title: String
  author: User @relation(name: "UserPosts")
}

entity User {
  id: UUID primaryKey
  name: String
  posts: Post[] @relation(name: "UserPosts")
}
```

#### Many-to-Many (N:M)

A join table is automatically inferred and managed by the ORM.

```dsl
entity Product {
  id: UUID primaryKey
  name: String
  categories: Category[]
}

entity Category {
  id: UUID primaryKey
  name: String
  products: Product[]
}
```

### 3.5. Enums

Enums are defined at the top level and can be referenced by entities.

```dsl
enum UserRole {
  ADMIN
  EDITOR
  VIEWER
}

entity User {
  role: UserRole default(VIEWER)
}
```

---

## 4. `page` Blocks: Defining UI

Pages describe the application's user interface screens.

### 4.1. Page Types

| Type        | Description                                                              |
|-------------|--------------------------------------------------------------------------|
| `table`     | A data grid for listing entity records. Supports sorting, filtering, pagination. |
| `form`      | A form for creating or updating an entity record.                        |
| `details`   | A read-only view of a single entity record.                              |
| `custom`    | A blank page for adding custom React components.                         |

### 4.2. `table` Page Example

```dsl
page UserList {
  type: table
  title: "Manage Users"
  entity: User
  route: "/users"
  permissions: [ADMIN, EDITOR]

  columns: [
    { field: firstName, label: "First Name" },
    { field: email, label: "Email Address" },
    { field: role, label: "Role" }
  ]

  actions: [
    { type: create, targetPage: UserForm },
    { type: edit, targetPage: UserForm },
    { type: view, targetPage: UserDetails },
    { type: delete }
  ]

  filters: [role, createdAt]
}
```

### 4.3. `form` Page Example

```dsl
page UserForm {
  type: form
  title: "User Profile"
  entity: User
  route: "/users/:id/edit"
  permissions: [ADMIN]

  fields: [
    { field: firstName, type: text },
    { field: lastName, type: text },
    { field: email, type: email },
    { field: role, type: select, options: UserRole }
  ]

  onSuccess: {
    action: navigate,
    target: "/users"
  }
}
```

---

## 5. `workflow` Blocks: Defining Business Logic

Workflows chain together actions to perform complex business processes.

```dsl
workflow UserOnboarding {
  trigger: {
    event: "user.created",
    entity: User
  }

  steps: [
    {
      action: sendEmail,
      inputs: {
        template: "welcome",
        recipient: trigger.entity.email
      }
    }
  ]
}
```

---

## 6. `config` Blocks: System-Wide Configuration

Config blocks define global settings for the application.

### 6.1. `auth` Config

Defines the authentication strategy for the application.

```dsl
config auth {
  provider: jwt
  userEntity: User
}
```

### 6.2. `integrations` Config

Configures third-party services.

```dsl
config integrations {
  email: {
    provider: sendgrid
    apiKey: env(SENDGRID_API_KEY)
    defaultFrom: "noreply@myapp.com"
  }
}
```
