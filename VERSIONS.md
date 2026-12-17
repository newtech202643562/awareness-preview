# سجل النسخ — awareness-preview

القاعدة: كل تعديل بيتعمل في كوميت منفصل برسالة واضحة، وبيتخزن معاه نسخة كاملة من الملفات في مجلد بتاريخها تحت `versions/`. أي رجوع بيتم بنسخ ملفات النسخة المعتمدة كما هي، مش بإعادة كتابة.

| النسخة | التاريخ | المجلد | الحالة |
|---|---|---|---|
| v1-approved | 2026-12-17 | `versions/v1-approved-2026-12-17/` | معتمدة (الصفحة الرسمية) |

## إزاي نرجّع لنسخة معتمدة

```bash
# من جذر الريبو
cp -a versions/v1-approved-2026-12-17/. .
git add -A && git commit -m "rollback to v1-approved" && git push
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
