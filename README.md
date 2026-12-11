[![تلال | TILAL • اضغط للعب في المتصفح](assets/tilal-cover.jpg)](https://saudalkabir.github.io/tilal/)

<p align="center"><strong><a href="https://saudalkabir.github.io/tilal/">العب تلال الآن · Play Tilal</a></strong></p>

## تلال | TILAL

تلال لعبة مكعّبات ثلاثية الأبعاد للاعب واحد بواجهة عربية وإنجليزية. استكشف الوادي، اصعد إلى الجزيرة العائمة أو ابنِ بيتك في السهل. غيّر نوع الخريطة وبذرتها لإنشاء عالم آخر. حجم العالم 192 × 192 مكعّبًا وارتفاعه 72 مكعّبًا.

## التشغيل

- افتح `index.html` في متصفح حديث يدعم WebGL 2. كل الأصول والمكتبات مدمجة فيه ويعمل من ملف محلي بلا إنترنت.
- في نسخة الموقع، انتظر ظهور «جاهز بلا إنترنت» ثم ارجع إلى الرابط نفسه من نفس المتصفح. يتطلب التخزين المؤقت HTTPS أو localhost.
- اختر «العب الآن» للوصول إلى وادي تلال، أو أنشئ عالمًا من «عالم جديد». استخدم البذرة `sunlit-27` مع وادي الندى لإعادة إنشاء خريطة البداية.
- وضع البناء الحر يتيح الطيران والمواد غير المحدودة وتبديل الوقت من القائمة. في وضع البقاء، اجمع المكعّبات وصنّع المواد وتناول التوت. السقوط من ارتفاع كبير ونفاد الهواء تحت الماء يُنقصان الصحة. تجد مدخل المغارة خلف نقطة البداية في الخرائط الطبيعية.
- الحفظ تلقائي في المتصفح كل تسع ثوانٍ وعند التوقف. لكل جهاز ومتصفح وعنوان تخزين مستقل. لتأمين نسخة أو نقلها، صدّر ملف `.tilal` من القائمة واستورده من «عوالمي». مشاركة البذرة تعيد تضاريس الخريطة فقط. لا توجد مزامنة سحابية أو جلسات جماعية.

| الإجراء | لوحة المفاتيح والماوس |
| --- | --- |
| الحركة والجري | WASD و Shift |
| النظر | الماوس أو الأسهم |
| القفز والسباحة للأعلى | مسافة |
| التعدين والبناء | الزر الأيسر والأيمن أو Q و X |
| اختيار مادة | 1 إلى 9 أو عجلة الماوس |
| الحقيبة والتصنيع | E |
| الخريطة | M |
| الطيران في البناء الحر | F أو نقرتان على المسافة |
| الصعود والنزول في الطيران | مسافة و Shift |
| تناول التوت | R |
| إيقاف وحفظ | Esc أو P |

على الجوال استخدم عصا الحركة، واسحب للنظر واضغط على أزرار التكسير والبناء والقفز. اضغط باستمرار للتعدين في البقاء.

## Development

Tilal is a self-contained single-player voxel sandbox. Open `index.html` directly or serve the repository root on a static HTTPS host. No account or runtime dependency download is needed. The optional service worker caches the HTML for offline revisits. Local storage availability for file URLs depends on the browser. Export a save before moving files or clearing site data.

To modify the source, use a current Node.js installation and run

```sh
npm ci
npm test
npm run build
```

The build generates `index.html` and a content-versioned `sw.js`. On GitHub Pages use the main branch and root folder. The game is compatible with project subpaths.

- `src/world.js` generates seeded terrain, validates saves and defines materials and recipes.
- `src/game.js` implements input simulation, collision, ray traversal, crafting and survival.
- `src/renderer.js` builds chunk meshes, light and sky shaders, particles and wildlife.
- `src/art.js` draws the texture atlas, inventory art and title lettering.
- `src/main.js`, `src/page.html`, `src/style.css` and `src/icons.js` provide the interface and browser controls.

The title landscape was generated for this game. See [art notes](assets/ART.md), [Three.js license](assets/Three-LICENSE.txt) and [Cairo font license](assets/Cairo-LICENSE.txt).
