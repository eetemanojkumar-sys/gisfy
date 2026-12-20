FROM alpine:3.20 AS site
WORKDIR /site
COPY index.html .
COPY nginx.conf .

FROM nginx:1.27-alpine
COPY --from=site /site/index.html /usr/share/nginx/html/index.html
COPY --from=site /site/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
