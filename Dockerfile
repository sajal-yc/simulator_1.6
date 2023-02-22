FROM node:14.17.0 AS node
RUN mkdir /home/app
COPY . /home/app/
WORKDIR /home/app/

RUN npm install
RUN npm run build


FROM nginx:latest
RUN apt-get update && apt-get install gettext-base -y
COPY --from=node /home/app/public /var/www/html
WORKDIR /var/www/html
COPY --from=node /home/app/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
