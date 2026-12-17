# سجل النسخ — awareness-preview

القاعدة: كل تعديل بيتعمل في كوميت منفصل برسالة واضحة، وبيتخزن معاه نسخة كاملة من الملفات في مجلد بتاريخها تحت `versions/`. أي رجوع بيتم بنسخ ملفات النسخة المعتمدة كما هي، مش بإعادة كتابة.

| النسخة | التاريخ | المجلد | الحالة |
|---|---|---|---|
| v1-approved | 2026-12-17 | `versions/v1-approved-2026-12-17/` | تاريخية فقط — فيها باج CSS في اللوحة، متستخدمش للرجوع |
| **v1-approved-fixed** | 2026-12-17 | `versions/v1-approved-fixed-2026-12-17/` | **معتمدة — المرجع الحالي للرجوع** |

## إزاي نرجّع لنسخة معتمدة

```bash
# من جذر الريبو
cp -a versions/v1-approved-fixed-2026-12-17/. .
git add -A && git commit -m "rollback to v1-approved-fixed" && git push
```

## إزاي نعمل نسخة معتمدة جديدة

```bash
V="versions/v1-approved-$(date +%F-%H%M)"
mkdir -p "$V/assets"
cp index.html config.js trainer.html "$V/"
cp assets/*.css assets/*.js "$V/assets/"
git add -A && git commit -m "snapshot: $V"
git tag -a "$(basename $V)" -m "approved snapshot"
git push && git push --tags
```

## الفرق بين v1-approved و v1-approved-fixed
- commit 869f0db — trainer.html كان بيحمّل `assets/style.css` وهو مش موجود في الريبو ده، فصفحة اللوحة كانت تطلع بدون تنسيق والعناوين غامقة على خلفية غامقة. بقى يحمّل `assets/app.css?v=7`، وتصحيح تباين العناوين في الثيم الغامق.
- v1-approved-fixed = v1-approved + التصليح ده. أي رجوع يتم ليها، مش للأولى.
- لوحة المدرب غامقة وصفحة المتدربين فاتحة — ده مقصود، وميتغيّرش من غير موافقة.


