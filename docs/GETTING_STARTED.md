# Getting Started with Stalmer1

This guide will walk you through the process of creating, running, and deploying a complete full-stack application with Stalmer1.

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v16 or later)
- [Docker](https://www.docker.com/)

## Step 1: Install Stalmer1

Install the Stalmer1 CLI globally using npm:

```bash
npm install -g stalmer1
```

## Step 2: Initialize a New Project

Create a new project using the `stalmer1 init` command:

```bash
stalmer1 init my-app
cd my-app
```

This will create a new directory called `my-app` with the following files:

- `schema.dsl`: The main DSL file where you will define your application.
- `stalmer1.json`: Project configuration.

## Step 3: Define Your Application

Open the `schema.dsl` file and define your application's data models and pages. For this example, we'll create a simple blog:

```dsl
entity User {
  id: UUID primaryKey
  email: String unique
  password: Password
}

entity Post {
  id: UUID primaryKey
  title: String
  content: Text
  author: User @relation(name: "UserPosts")
}

page PostList {
  type: table
  entity: Post
  route: "/posts"
}

page PostForm {
  type: form
  entity: Post
  route: "/posts/new"
}
```

## Step 4: Generate the Code

Now, generate the application code using the `stalmer1 generate` command:

```bash
stalmer1 generate
```

This will create a `src` directory containing the complete frontend and backend code for your application.

## Step 5: Run the Application

Start the application using the `stalmer1 serve` command:

```bash
stalmer1 serve
```

This will start the development server, and you can view your application at `http://localhost:3000`.

## Step 6: Using Virtual Fields (Advanced)

Virtual fields allow you to add calculated properties to your entities without storing them in the database. Let's enhance our blog example with some virtual fields:

```dsl
entity User {
  id: UUID primaryKey
  email: String unique
  password: Password
  firstName: String
  lastName: String
  fullName: String @virtual(from: "user.resolvers.ts#getFullName")
  posts: Post[] @relation(name: "UserPosts")
  postCount: Int @virtual(from: "user.resolvers.ts#getPostCount")
}

entity Post {
  id: UUID primaryKey
  title: String
  content: Text
  author: User @relation(name: "UserPosts")
  createdAt: DateTime readonly
  preview: String @virtual(from: "post.resolvers.ts#generatePreview")
  readingTime: Int @virtual(from: "post.resolvers.ts#calculateReadingTime")
}
```

After regenerating the code, you'll find resolver files created in your backend:

**src/server/user/user.resolvers.ts:**
```typescript
import { User } from '@prisma/client';

export function getFullName(user: User): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function getPostCount(user: User): number {
  // In a real app, you'd query the database here
  // For now, return a placeholder
  return 0;
}
```

**src/server/post/post.resolvers.ts:**
```typescript
import { Post } from '@prisma/client';

export function generatePreview(post: Post): string {
  const maxLength = 150;
  if (post.content.length <= maxLength) {
    return post.content;
  }
  return post.content.substring(0, maxLength) + '...';
}

export function calculateReadingTime(post: Post): number {
  const wordsPerMinute = 200;
  const wordCount = post.content.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
}
```

These virtual fields will be automatically included in API responses and can be used in your frontend just like regular fields.

## Step 7: Deploy the Application

Stalmer1 makes deployment easy. To deploy your application using Docker, simply run:

```bash
stalmer1 deploy --target docker
```

This will create a production-ready Docker image and run it.
