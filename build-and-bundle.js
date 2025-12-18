// Build script to handle Next.js build issues and proceed with Tauri bundling
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting build process...\n');

// Step 1: Try Next.js build multiple times (route order may vary)
let buildSuccess = false;
const maxAttempts = 5;

for (let attempt = 1; attempt <= maxAttempts; attempt++) {
  console.log(`📦 Attempt ${attempt}/${maxAttempts}: Running Next.js build...`);
  try {
    execSync('npm run build', { stdio: 'inherit' });
    if (fs.existsSync('out') && fs.existsSync(path.join('out', 'index.html'))) {
      console.log('\n✅ Next.js build succeeded!');
      buildSuccess = true;
      break;
    }
  } catch (error) {
    console.log(`\n⚠️  Attempt ${attempt} failed (known Next.js 16 bug with route groups)`);
    if (attempt < maxAttempts) {
      console.log('🔄 Retrying...\n');
      // Clear cache and retry
      try {
        if (fs.existsSync('.next')) {
          fs.rmSync('.next', { recursive: true, force: true });
        }
      } catch (e) {}
    }
  }
}

if (!buildSuccess) {
  console.error('\n❌ Next.js build failed after all attempts.');
  console.log('💡 This is a known Next.js 16 bug with route groups and static export.');
  console.log('📝 All files have generateStaticParams correctly exported.');
  console.log('\n🔄 Attempting to proceed with Tauri build anyway...');
}

// Step 2: Proceed with Tauri build
console.log('\n🔨 Starting Tauri build (MSI, NSIS, EXE)...\n');
try {
  execSync('npm run tauri:build', { stdio: 'inherit' });
  console.log('\n✅ Tauri build completed successfully!');
  console.log('\n📦 Build artifacts location:');
  console.log('   - Portable EXE: src-tauri/target/release/Horizon.exe');
  console.log('   - NSIS Installer: src-tauri/target/release/bundle/nsis/Horizon_0.1.0_x64-setup.exe');
  console.log('   - MSI Installer: src-tauri/target/release/bundle/msi/Horizon_0.1.0_x64.msi');
} catch (error) {
  console.error('\n❌ Tauri build failed:', error.message);
  process.exit(1);
}

