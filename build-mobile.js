#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Building MyNipto for mobile deployment...');

try {
  // Step 1: Build Angular frontend
  console.log('📦 Building Angular frontend...');
  process.chdir(path.join(__dirname, 'frontend'));
  execSync('npm run build', { stdio: 'inherit' });
  
  // Step 2: Copy built files to Cordova www directory
  console.log('📱 Copying files to Cordova www directory...');
  const sourceDir = path.join(__dirname, 'frontend', 'dist', 'mynipto-frontend');
  const targetDir = path.join(__dirname, 'mobile', 'www');
  
  // Clear existing www directory (except cordova.js)
  if (fs.existsSync(targetDir)) {
    const files = fs.readdirSync(targetDir);
    files.forEach(file => {
      if (file !== 'cordova.js' && file !== 'cordova_plugins.js' && file !== 'plugins') {
        const filePath = path.join(targetDir, file);
        if (fs.statSync(filePath).isDirectory()) {
          fs.rmSync(filePath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(filePath);
        }
      }
    });
  }
  
  // Copy new files
  // execSync(`cp -r "${sourceDir}"/* "${targetDir}"/`, { stdio: 'inherit' });
  
  // Custom recursive copy function
  function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();
    
    if (isDirectory) {
      if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest);
      }
      
      fs.readdirSync(src).forEach(childItemName => {
        copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
      });
    } else {
      fs.copyFileSync(src, dest);
    }
  }

  // Copy contents of sourceDir to targetDir
  if (fs.existsSync(sourceDir)) {
    fs.readdirSync(sourceDir).forEach(file => {
       copyRecursiveSync(path.join(sourceDir, file), path.join(targetDir, file));
    });
  } else {
      throw new Error(`Source directory not found: ${sourceDir}`);
  }
  
  // Step 3: Update index.html for Cordova
  console.log('🔧 Updating index.html for Cordova...');
  const indexPath = path.join(targetDir, 'index.html');
  let indexContent = fs.readFileSync(indexPath, 'utf8');
  
  // Add Cordova script if not present
  if (!indexContent.includes('cordova.js')) {
    indexContent = indexContent.replace(
      '</head>',
      '  <script src="cordova.js"></script>\n</head>'
    );
  }
  
  // Update base href for Cordova
  indexContent = indexContent.replace(
    '<base href="/">',
    '<base href="./">'
  );
  
  fs.writeFileSync(indexPath, indexContent);
  
  console.log('✅ Mobile build completed successfully!');
  console.log('📱 You can now run:');
  console.log('   cd mobile && cordova run android');
  console.log('   cd mobile && cordova run ios');
  
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}