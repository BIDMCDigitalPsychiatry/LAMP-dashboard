FROM node:20.11
WORKDIR /usr/src/app
COPY package*.json ./
RUN npm install -g npm@10.8.2
RUN npm install
COPY . .
RUN npm run build
# Pre-compress text files so nginx can serve them with gzip_static (see nginx/default.conf)
RUN find build -type f \( -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.svg' \) -size +1k -exec gzip -9 -k {} +
FROM nginx:alpine
COPY --from=0 /usr/src/app/build/ /usr/share/nginx/html
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
