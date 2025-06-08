{ pkgs }: {
  deps = [
    pkgs.nodejs-18_x,
    pkgs.nodePackages.typescript-language-server,
    pkgs.yarn,
    pkgs.replitPackages.jest
  ];
  env = {
    LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath [
      pkgs.stdenv.cc.cc.lib,
      pkgs.zlib
    ];
  };
}
