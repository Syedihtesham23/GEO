import fs from 'fs';
import path from 'path';
import { query, testConnection } from '../config/database';

const runMigration = async () => {
  console.log('🚀 Running database migration...');
  await testConnection();
  
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  
  // Split by semicolons but handle dollar-quoted strings
  const statements: string[] = [];
  let currentStatement = '';
  let inDollarQuote = false;

  for (let i = 0; i < schema.length; i++) {
    const char = schema[i];
    const nextChar = schema[i + 1];

    if (char === '$' && nextChar === '$') {
      inDollarQuote = !inDollarQuote;
      currentStatement += '$$';
      i++; // skip next char
      continue;
    }

    currentStatement += char;

    if (char === ';' && !inDollarQuote) {
      const stmt = currentStatement.trim();
      if (stmt.length > 0) {
        statements.push(stmt);
      }
      currentStatement = '';
    }
  }

  if (currentStatement.trim().length > 0) {
    statements.push(currentStatement.trim());
  }
  
  for (const statement of statements) {
    try {
      await query(statement);
    } catch (err: any) {
      if (err.message.includes('already exists')) {
        console.log('  ℹ️  Already exists, skipping...');
      } else {
        console.error('  ❌ Error executing:', statement.substring(0, 80));
        throw err;
      }
    }
  }
  
  console.log('✅ Migration completed!');
  process.exit(0);
};

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
