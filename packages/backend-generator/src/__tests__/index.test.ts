import { generateBackend, generateDockerFiles } from '..';
import * as fs from 'fs';
import { IApp, parseDSL } from '@stalmer1/core';
import path from 'path';
import os from 'os';

describe('generateBackend', () => {
  let parsedApp: IApp;
  let tempDir: string;

  beforeAll(() => {
    const dslFilePath = path.join(__dirname, 'test-app.dsl');
    const dslContent = fs.readFileSync(dslFilePath, 'utf-8');
    
    try {
      parsedApp = parseDSL(dslContent);
    } catch (error) {
      console.error('Error parsing DSL file:', error);
      throw error;
    }
  });

  beforeEach(() => {
    // Create a unique temporary directory for each test run
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backend-test-'));
  });

  afterEach(() => {
    // Clean up the temporary directory after each test
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('should generate backend files in a temporary directory', async () => {
    await generateBackend(parsedApp, tempDir);

    // Verify that some expected files and directories were created
    expect(fs.existsSync(path.join(tempDir, 'prisma/schema.prisma'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/user/user.module.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/user/user.controller.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/user/user.service.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/post/post.module.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/post/post.controller.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/post/post.service.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'package.json'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/app.module.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/main.ts'))).toBe(true);
  });

  it('should generate Docker files in a temporary directory', () => {
    generateDockerFiles(parsedApp, tempDir, parsedApp.config?.db);

    // Verify that some expected files and directories were created
    expect(fs.existsSync(path.join(tempDir, 'backend/Dockerfile'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'frontend/Dockerfile'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'docker-compose.yml'))).toBe(true);
  });


  it('should generate resolver files for entities with virtual fields', async () => {
    // Create a test app with virtual fields
    const dslWithVirtual = `
entity User {
  firstName: String
  lastName: String
  fullName: String @virtual(from: "user.resolvers.ts#getFullName")
}

entity Product {
  price: Float
  tax: Float
  totalPrice: Float @virtual(from: "product.resolvers.ts#calculateTotalPrice")
}`;
    
    const appWithVirtual = parseDSL(dslWithVirtual);
    await generateBackend(appWithVirtual, tempDir);

    // Check that resolver files are generated
    expect(fs.existsSync(path.join(tempDir, 'src/server/user/user.resolvers.ts'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'src/server/product/product.resolvers.ts'))).toBe(true);

    // Check resolver file content
    const userResolverContent = fs.readFileSync(path.join(tempDir, 'src/server/user/user.resolvers.ts'), 'utf-8');
    expect(userResolverContent).toContain('export function getFullName');
    expect(userResolverContent).toContain('import { User } from \'@prisma/client\'');
    expect(userResolverContent).toContain('// Example: return `${entity.firstName} ${entity.lastName}`;');
    expect(userResolverContent).toContain('return null;');

    const productResolverContent = fs.readFileSync(path.join(tempDir, 'src/server/product/product.resolvers.ts'), 'utf-8');
    expect(productResolverContent).toContain('export function calculateTotalPrice');
    expect(productResolverContent).toContain('import { Product } from \'@prisma/client\'');

    // Check that services import resolvers
    const userServiceContent = fs.readFileSync(path.join(tempDir, 'src/user/user.service.ts'), 'utf-8');
    expect(userServiceContent).toContain('import { getFullName } from \'../server/user/user.resolvers\'');
    expect(userServiceContent).toContain('_addVirtualFields');
    expect(userServiceContent).toContain('result.fullName = await getFullName(entity);');

    // Check that Prisma schema does not include virtual fields
    const prismaSchema = fs.readFileSync(path.join(tempDir, 'prisma/schema.prisma'), 'utf-8');
    expect(prismaSchema).not.toContain('fullName');
    expect(prismaSchema).not.toContain('totalPrice');
  });

  it('should not overwrite existing resolver files', async () => {
    const dslWithVirtual = `
entity User {
  firstName: String
  lastName: String
  fullName: String @virtual(from: "user.resolvers.ts#getFullName")
}`;
    
    const appWithVirtual = parseDSL(dslWithVirtual);
    
    // Generate backend first time
    await generateBackend(appWithVirtual, tempDir);
    
    // Modify the resolver file
    const resolverPath = path.join(tempDir, 'src/server/user/user.resolvers.ts');
    const customContent = '// Custom implementation\nexport function getFullName() { return "custom"; }';
    fs.writeFileSync(resolverPath, customContent);
    
    // Generate backend again
    await generateBackend(appWithVirtual, tempDir);
    
    // Check that the custom content is preserved
    const resolverContent = fs.readFileSync(resolverPath, 'utf-8');
    expect(resolverContent).toBe(customContent);
  });
});
