// Pre-build cleanup script to remove locked installer files
const fs = require('fs');
const path = require('path');

console.log('🧹 Cleaning up old installer files...\n');

const installerPaths = [
  path.join('src-tauri', 'target', 'release', 'bundle', 'nsis', 'Horizon_0.1.0_x64-setup.exe'),
  path.join('src-tauri', 'target', 'release', 'bundle', 'msi', 'Horizon_0.1.0_x64.msi'),
];

let deletedCount = 0;
let lockedCount = 0;

installerPaths.forEach(installerPath => {
  if (fs.existsSync(installerPath)) {
    try {
      // Try to rename first (sometimes works when delete doesn't)
      const backupPath = installerPath + '.old';
      if (fs.existsSync(backupPath)) {
        try {
          fs.unlinkSync(backupPath);
        } catch (e) {
          // Ignore errors deleting old backup
        }
      }
      
      try {
        fs.renameSync(installerPath, backupPath);
        console.log(`✅ Renamed: ${path.basename(installerPath)}`);
        deletedCount++;
        
        // Try to delete the renamed file after a short delay
        setTimeout(() => {
          try {
            if (fs.existsSync(backupPath)) {
              fs.unlinkSync(backupPath);
              console.log(`   → Deleted backup file`);
            }
          } catch (e) {
            // If still locked, leave the .old file
          }
        }, 500);
      } catch (renameError) {
        // If rename fails, try direct delete
        try {
          fs.unlinkSync(installerPath);
          console.log(`✅ Deleted: ${path.basename(installerPath)}`);
          deletedCount++;
        } catch (deleteError) {
          console.log(`⚠️  Locked (cannot delete): ${path.basename(installerPath)}`);
          console.log(`   → File is being used by another process`);
          console.log(`   → Try closing File Explorer windows in this folder`);
          lockedCount++;
        }
      }
    } catch (error) {
      console.log(`⚠️  Error handling: ${path.basename(installerPath)} - ${error.message}`);
      lockedCount++;
    }
  }
});

if (lockedCount > 0) {
  console.log(`\n⚠️  ${lockedCount} file(s) could not be deleted (locked by another process)`);
  console.log('💡 Solutions:');
  console.log('   1. Close File Explorer windows in the project folder');
  console.log('   2. Wait 10-30 seconds for antivirus to finish scanning');
  console.log('   3. Run PowerShell as Administrator and try again');
  console.log('   4. Restart your computer if the issue persists\n');
  process.exit(1);
}

if (deletedCount > 0) {
  console.log(`\n✅ Cleaned up ${deletedCount} file(s)\n`);
} else {
  console.log('\n✅ No old installer files found\n');
}













