declare module "*.svg?url" {
  const url: string;
  export default url;
}

declare module "*.sql?raw" {
  const text: string;
  export default text;
}

declare module "*.png?url" {
  const url: string;
  export default url;
}

declare module "*.sql?url" {
  const url: string;
  export default url;
}
